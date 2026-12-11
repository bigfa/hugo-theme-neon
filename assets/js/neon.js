/**
 * Neon for Hugo — Progressive Enhancement (vanilla JS, zero dependencies).
 * 1. Header <details> disclosures (search, mobile menu, overflow menu).
 * 2. Sticky TOC & Archives year rail scroll-spy.
 * 3. Priority+ desktop navigation overflow ("More ▾").
 * 4. Copy post permalink button.
 * 5. Dynamic threaded comments client (actionDomain REST API).
 * 6. Static index.json search page client.
 * 7. Douban shelf loader (.db--container).
 */
(function () {
	'use strict';

	var isRTL = document.documentElement.dir === 'rtl';

	function createNeonIcon(name) {
		var resolved = name;
		if (name === 'arrow-forward') {
			resolved = isRTL ? 'arrow-left' : 'arrow-right';
		} else if (name === 'arrow-back') {
			resolved = isRTL ? 'arrow-right' : 'arrow-left';
		} else if (name === 'arrow-external') {
			resolved = isRTL ? 'arrow-up-left' : 'arrow-up-right';
		} else if (name === 'reply') {
			resolved = isRTL ? 'corner-down-left' : 'corner-down-right';
		}

		var paths = {
			'arrow-right': 'M2.5 8h11M9 3.5L13.5 8 9 12.5',
			'arrow-left': 'M13.5 8h-11M7 3.5L2.5 8 7 12.5',
			'arrow-up': 'M8 13.5v-11M3.5 7L8 2.5 12.5 7',
			'arrow-down': 'M8 2.5v11M3.5 9L8 13.5 12.5 9',
			'arrow-up-right': 'M4.25 11.75L11.75 4.25M5.75 4.25h6v6',
			'arrow-up-left': 'M11.75 11.75L4.25 4.25M10.25 4.25h-6v6',
			'corner-down-right': 'M3.5 3.5v5.25a1.25 1.25 0 0 0 1.25 1.25H12.5M9.25 6.75L12.5 10l-3.25 3.25',
			'corner-down-left': 'M12.5 3.5v5.25a1.25 1.25 0 0 1-1.25 1.25H3.5M6.75 6.75L3.5 10l3.25 3.25'
		};

		var d = paths[resolved];
		if (!d) {
			return document.createTextNode('');
		}

		var svgNS = 'http://www.w3.org/2000/svg';
		var svg = document.createElementNS(svgNS, 'svg');
		svg.setAttribute('class', 'neon-icon neon-icon--' + name);
		svg.setAttribute('viewBox', '0 0 16 16');
		svg.setAttribute('width', '14');
		svg.setAttribute('height', '14');
		svg.setAttribute('fill', 'none');
		svg.setAttribute('stroke', 'currentColor');
		svg.setAttribute('stroke-width', '1.45');
		svg.setAttribute('stroke-linecap', 'round');
		svg.setAttribute('stroke-linejoin', 'round');
		svg.setAttribute('aria-hidden', 'true');
		svg.setAttribute('focusable', 'false');

		var pathEl = document.createElementNS(svgNS, 'path');
		pathEl.setAttribute('d', d);
		svg.appendChild(pathEl);
		return svg;
	}

	function safeHttpUrl(raw) {
		if (!raw || typeof raw !== 'string') {
			return '';
		}
		var trimmed = raw.trim();
		if (trimmed.indexOf('//') === 0) {
			return 'https:' + trimmed;
		}
		if (/^https?:\/\//i.test(trimmed)) {
			try {
				var parsed = new URL(trimmed);
				if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
					return parsed.href;
				}
			} catch (err) {
				return '';
			}
		}
		if (trimmed.charAt(0) === '/' && trimmed.charAt(1) !== '/') {
			return trimmed;
		}
		return '';
	}

	function formatCount(templateOne, templateOther, count) {
		var tpl = count === 1 ? templateOne : templateOther;
		return (tpl || '%s').replace('%s', String(count));
	}

	function setCookie(name, value, days) {
		var expires = '';
		if (days) {
			var date = new Date();
			date.setTime(date.getTime() + days * 24 * 60 * 60 * 1000);
			expires = '; expires=' + date.toUTCString();
		}
		var secure = window.location.protocol === 'https:' ? '; Secure' : '';
		document.cookie = name + '=' + encodeURIComponent(value || '') + expires + '; path=/; SameSite=Lax' + secure;
	}

	function getCookie(name) {
		var prefix = name + '=';
		var parts = document.cookie ? document.cookie.split(';') : [];
		for (var i = 0; i < parts.length; i++) {
			var item = parts[i].trim();
			if (item.indexOf(prefix) === 0) {
				try {
					return decodeURIComponent(item.slice(prefix.length));
				} catch (err) {
					return '';
				}
			}
		}
		return '';
	}

	function sanitizeCommentFragment(rawHtml) {
		var allowedTags = {
			P: true,
			BR: true,
			A: true,
			STRONG: true,
			B: true,
			EM: true,
			I: true,
			CODE: true,
			PRE: true,
			BLOCKQUOTE: true,
			UL: true,
			OL: true,
			LI: true,
			DEL: true,
			S: true,
			SPAN: true
		};
		var frag = document.createDocumentFragment();
		var text = String(rawHtml || '').trim();
		if (!text) {
			return frag;
		}

		// Plain text without HTML tags: split into clean paragraphs.
		if (text.indexOf('<') === -1) {
			text.split(/\r?\n{2,}/).forEach(function (para) {
				var p = document.createElement('p');
				var lines = para.split(/\r?\n/);
				lines.forEach(function (line, idx) {
					if (idx > 0) {
						p.appendChild(document.createElement('br'));
					}
					p.appendChild(document.createTextNode(line));
				});
				frag.appendChild(p);
			});
			return frag;
		}

		var doc = new window.DOMParser().parseFromString(text, 'text/html');

		function cleanNode(node) {
			if (node.nodeType === 3) {
				return document.createTextNode(node.nodeValue || '');
			}
			if (node.nodeType !== 1) {
				return null;
			}
			var tag = node.tagName.toUpperCase();
			if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'IFRAME' || tag === 'OBJECT' || tag === 'EMBED') {
				return null;
			}
			if (!allowedTags[tag]) {
				var wrap = document.createDocumentFragment();
				Array.prototype.forEach.call(node.childNodes, function (child) {
					var cleaned = cleanNode(child);
					if (cleaned) {
						wrap.appendChild(cleaned);
					}
				});
				return wrap;
			}
			var el = document.createElement(tag.toLowerCase());
			if (tag === 'A') {
				var href = safeHttpUrl(node.getAttribute('href') || '');
				if (href) {
					el.setAttribute('href', href);
					el.setAttribute('rel', 'external nofollow ugc noopener noreferrer');
					if (/^https?:\/\//i.test(href)) {
						el.setAttribute('target', '_blank');
					}
				}
			}
			Array.prototype.forEach.call(node.childNodes, function (child) {
				var cleaned = cleanNode(child);
				if (cleaned) {
					el.appendChild(cleaned);
				}
			});
			return el;
		}

		var hasBlock = false;
		Array.prototype.forEach.call(doc.body.childNodes, function (child) {
			if (child.nodeType === 1 && /^(P|PRE|BLOCKQUOTE|UL|OL)$/i.test(child.tagName)) {
				hasBlock = true;
			}
		});

		if (hasBlock) {
			Array.prototype.forEach.call(doc.body.childNodes, function (child) {
				var cleaned = cleanNode(child);
				if (cleaned) {
					frag.appendChild(cleaned);
				}
			});
		} else {
			var pWrap = document.createElement('p');
			Array.prototype.forEach.call(doc.body.childNodes, function (child) {
				var cleaned = cleanNode(child);
				if (cleaned) {
					pWrap.appendChild(cleaned);
				}
			});
			frag.appendChild(pWrap);
		}
		return frag;
	}

	// 1. Coordinate header <details> disclosures (search, mobile menu, overflow menu).
	var disclosures = [];

	function registerDisclosure(details) {
		disclosures.push(details);
		details.addEventListener('toggle', function () {
			if (details.classList.contains('site-mobile-nav')) {
				document.body.classList.toggle('neon-mobile-nav-open', details.open);
			}
			if (!details.open) {
				return;
			}
			disclosures.forEach(function (other) {
				if (other !== details && other.open) {
					other.open = false;
				}
			});
			var input = details.querySelector('input[type="search"]');
			if (input && details.classList.contains('site-search-details')) {
				window.requestAnimationFrame(function () {
					input.focus();
				});
			}
		});
	}

	var mobileNavDetails = document.querySelector('.site-mobile-nav');
	if (mobileNavDetails) {
		document.addEventListener('focusin', function (event) {
			if (mobileNavDetails.open && !mobileNavDetails.contains(event.target)) {
				mobileNavDetails.open = false;
			}
		});
		window.addEventListener('resize', function () {
			if (window.innerWidth > 820 && mobileNavDetails.open) {
				mobileNavDetails.open = false;
			}
		}, { passive: true });
	}

	document.querySelectorAll('.site-search-details, .site-mobile-nav').forEach(registerDisclosure);

	document.addEventListener('keydown', function (event) {
		if (event.key !== 'Escape') {
			return;
		}
		disclosures.forEach(function (details) {
			if (details.open) {
				details.open = false;
				var summary = details.querySelector('summary');
				if (summary) {
					summary.focus();
				}
			}
		});
	});

	document.addEventListener('click', function (event) {
		disclosures.forEach(function (details) {
			if (details.open && !details.contains(event.target)) {
				details.open = false;
			}
		});
	});

	function fragmentId(fragment) {
		if (fragment.charAt(0) !== '#') {
			return '';
		}
		try {
			return decodeURIComponent(fragment.slice(1));
		} catch (error) {
			return '';
		}
	}

	// 2. Highlight active section in desktop sticky TOC or Archives year rail.
	var tocLinks = Array.prototype.slice.call(
		document.querySelectorAll('.neon-toc-rail .neon-toc-link, .archives-rail .archives-year-link')
	);

	if (tocLinks.length > 0) {
		var linkById = Object.create(null);
		var headings = [];

		tocLinks.forEach(function (link) {
			var id = fragmentId(link.getAttribute('href') || '');
			var target = id && document.getElementById(id);
			if (target) {
				linkById[id] = link;
				headings.push(target);
			}
		});

		var activeId = '';
		var updateActive = function () {
			if (headings.length === 0) {
				return;
			}
			var current = headings[0].id;
			var offset = 140;
			for (var i = 0; i < headings.length; i++) {
				if (headings[i].getBoundingClientRect().top <= offset) {
					current = headings[i].id;
				} else {
					break;
				}
			}
			if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 40) {
				current = headings[headings.length - 1].id;
			}
			if (current !== activeId) {
				activeId = current;
				tocLinks.forEach(function (link) {
					link.classList.toggle('is-active', link === linkById[activeId]);
				});
			}
		};

		var ticking = false;
		var onScroll = function () {
			if (!ticking) {
				ticking = true;
				window.requestAnimationFrame(function () {
					updateActive();
					ticking = false;
				});
			}
		};

		window.addEventListener('scroll', onScroll, { passive: true });
		window.addEventListener('resize', onScroll, { passive: true });
		updateActive();
	}

	// Keep the archive year in sync without moving the page when revealing its link.
	var archiveNav = document.querySelector('.archives-cadence');
	if (archiveNav) {
		var archiveYears = [];
		var archiveYearById = Object.create(null);
		archiveNav.querySelectorAll('.archives-cadence-link').forEach(function (link) {
			var id = fragmentId(link.getAttribute('href') || '');
			var section = id && document.getElementById(id);
			if (section) {
				var year = { link: link, section: section };
				archiveYears.push(year);
				archiveYearById[id] = year;
			}
		});

		if (archiveYears.length) {
			var activeYear = null;
			var requestedYear = null;
			var remainingDistance = 0;
			var archiveTicking = false;
			var navWidth = archiveNav.clientWidth;
			var navHeight = archiveNav.clientHeight;
			var navScrollWidth = archiveNav.scrollWidth;
			var navScrollHeight = archiveNav.scrollHeight;

			var revealYear = function (year) {
				if (archiveNav.contains(document.activeElement) && document.activeElement !== year.link) {
					return;
				}
				var navRect = archiveNav.getBoundingClientRect();
				var linkRect = year.link.getBoundingClientRect();
				var left = navRect.left + archiveNav.clientLeft;
				var top = navRect.top + archiveNav.clientTop;
				var x = linkRect.left < left ? linkRect.left - left : Math.max(0, linkRect.right - left - archiveNav.clientWidth);
				var y = linkRect.top < top ? linkRect.top - top : Math.max(0, linkRect.bottom - top - archiveNav.clientHeight);
				if (x) {
					archiveNav.scrollLeft += x;
				}
				if (y) {
					archiveNav.scrollTop += y;
				}
			};

			var setActiveYear = function (current) {
				if (current === activeYear) {
					return;
				}
				if (activeYear) {
					activeYear.link.classList.remove('is-active');
					activeYear.link.removeAttribute('aria-current');
				}
				activeYear = current;
				current.link.classList.add('is-active');
				current.link.setAttribute('aria-current', 'location');
				revealYear(current);
			};

			var updateArchiveYear = function () {
				var scrollTop = window.scrollY;
				var maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
				if (requestedYear) {
					// Stick with a native fragment jump while it approaches its landing point,
					// including when several short years land at the same document limit.
					var margin = parseFloat(window.getComputedStyle(requestedYear.section).scrollMarginTop) || 0;
					var destination = Math.max(0, Math.min(maxScroll, requestedYear.section.getBoundingClientRect().top + scrollTop - margin));
					var distance = Math.abs(destination - scrollTop);
					if (distance <= remainingDistance + 2) {
						remainingDistance = Math.min(remainingDistance, distance);
						return;
					}
					requestedYear = null;
				}
				if (maxScroll > 2 && scrollTop >= maxScroll - 2) {
					setActiveYear(archiveYears[archiveYears.length - 1]);
					return;
				}
				var current = archiveYears[0];
				var offset = Math.min(140, window.innerHeight * 0.25);
				for (var i = 0; i < archiveYears.length; i++) {
					if (archiveYears[i].section.getBoundingClientRect().top > offset) {
						break;
					}
					current = archiveYears[i];
				}
				setActiveYear(current);
			};

			var followYearFragment = function (fragment) {
				requestedYear = archiveYearById[fragmentId(fragment)] || null;
				if (requestedYear) {
					remainingDistance = Infinity;
					setActiveYear(requestedYear);
				}
				updateArchiveYear();
			};

			var scheduleArchiveYear = function () {
				if (!archiveTicking) {
					archiveTicking = true;
					window.requestAnimationFrame(function () {
						archiveTicking = false;
						updateArchiveYear();
						if (archiveNav.clientWidth !== navWidth || archiveNav.clientHeight !== navHeight ||
							archiveNav.scrollWidth !== navScrollWidth || archiveNav.scrollHeight !== navScrollHeight) {
							navWidth = archiveNav.clientWidth;
							navHeight = archiveNav.clientHeight;
							navScrollWidth = archiveNav.scrollWidth;
							navScrollHeight = archiveNav.scrollHeight;
							revealYear(activeYear);
						}
					});
				}
			};

			archiveNav.addEventListener('click', function (event) {
				if (!event.defaultPrevented && event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
					var link = event.target.closest('.archives-cadence-link');
					if (link) {
						followYearFragment(link.hash);
					}
				}
			});
			window.addEventListener('hashchange', function () {
				followYearFragment(window.location.hash);
			});
			window.addEventListener('scroll', scheduleArchiveYear, { passive: true });
			window.addEventListener('resize', scheduleArchiveYear, { passive: true });
			if (document.fonts && document.fonts.ready) {
				document.fonts.ready.then(scheduleArchiveYear);
			}
			followYearFragment(window.location.hash);
		}
	}

	// 3. Priority+ desktop navigation: move overflowing top-level items into a "More" <details> menu.
	var desktopNav = document.querySelector('.site-header-controls .site-nav');
	var desktopList = desktopNav ? desktopNav.querySelector('.site-nav-list') : null;

	if (desktopNav && desktopList) {
		var navItems = Array.prototype.filter.call(desktopList.children, function (el) {
			return el.tagName === 'LI';
		});

		if (navItems.length > 0) {
			var moreDetails = document.createElement('details');
			moreDetails.className = 'site-nav-more';
			moreDetails.hidden = true;

			var moreSummary = document.createElement('summary');
			moreSummary.className = 'site-nav-more-toggle';
			moreSummary.setAttribute('aria-label', desktopNav.getAttribute('data-more-aria') || 'More navigation items');

			var moreText = document.createElement('span');
			moreText.textContent = desktopNav.getAttribute('data-more-label') || 'More';

			var svgNS = 'http://www.w3.org/2000/svg';
			var caret = document.createElementNS(svgNS, 'svg');
			caret.setAttribute('class', 'site-nav-more-caret');
			caret.setAttribute('viewBox', '0 0 10 6');
			caret.setAttribute('width', '9');
			caret.setAttribute('height', '6');
			caret.setAttribute('fill', 'none');
			caret.setAttribute('stroke', 'currentColor');
			caret.setAttribute('stroke-width', '1.3');
			caret.setAttribute('stroke-linecap', 'round');
			caret.setAttribute('stroke-linejoin', 'round');
			caret.setAttribute('aria-hidden', 'true');
			caret.setAttribute('focusable', 'false');

			var caretPath = document.createElementNS(svgNS, 'path');
			caretPath.setAttribute('d', 'M1 1.25L5 4.75L9 1.25');
			caret.appendChild(caretPath);

			moreSummary.appendChild(moreText);
			moreSummary.appendChild(caret);

			var moreList = document.createElement('ul');
			moreList.className = 'site-nav-more-list';

			moreDetails.appendChild(moreSummary);
			moreDetails.appendChild(moreList);
			desktopNav.appendChild(moreDetails);
			registerDisclosure(moreDetails);

			var lastNavWidth = -1;
			var rafId = 0;

			var isCurrentItem = function (item) {
				return (
					item.classList.contains('current-menu-item') ||
					item.classList.contains('current_page_item') ||
					item.classList.contains('current-menu-ancestor') ||
					item.classList.contains('current_page_ancestor') ||
					Boolean(item.querySelector('[aria-current="page"]'))
				);
			};

			var updateOverflowNav = function (force) {
				try {
					if (desktopNav.offsetParent === null) {
						if (lastNavWidth !== 0) {
							moreDetails.open = false;
							moreDetails.hidden = true;
							moreDetails.classList.remove('has-current');
							desktopList.hidden = false;
							navItems.forEach(function (item) {
								if (item.parentNode !== desktopList) {
									desktopList.appendChild(item);
								}
							});
							lastNavWidth = 0;
						}
						return;
					}

					var available = desktopNav.clientWidth;
					if (!force && available === lastNavWidth) {
						return;
					}
					lastNavWidth = available;

					var activeEl = desktopNav.contains(document.activeElement) ? document.activeElement : null;
					var firstOverflowLink = activeEl === moreSummary ? moreList.querySelector('a[href]') : null;
					var wasOpen = moreDetails.open;

					desktopNav.classList.add('is-measuring');
					desktopList.hidden = false;
					moreDetails.open = false;
					moreDetails.hidden = true;

					navItems.forEach(function (item) {
						if (item.parentNode !== desktopList) {
							desktopList.appendChild(item);
						}
					});

					var listGap = parseFloat(window.getComputedStyle(desktopList).columnGap) || 0;
					var navGap = parseFloat(window.getComputedStyle(desktopNav).columnGap) || 0;
					var widths = navItems.map(function (item) {
						return item.getBoundingClientRect().width;
					});

					var totalWidth = widths.reduce(function (sum, w, idx) {
						return sum + w + (idx > 0 ? listGap : 0);
					}, 0);

					if (totalWidth <= available + 0.5) {
						moreDetails.classList.remove('has-current');
					} else {
						moreDetails.hidden = false;
						var moreWidth = moreDetails.getBoundingClientRect().width;
						var budget = available - moreWidth - navGap;
						var used = 0;
						var cutoff = 0;

						for (var i = 0; i < navItems.length; i++) {
							var step = widths[i] + (i > 0 ? listGap : 0);
							if (used + step <= budget + 0.5) {
								used += step;
								cutoff = i + 1;
							} else {
								break;
							}
						}

						var hasCurrent = false;
						for (var j = cutoff; j < navItems.length; j++) {
							moreList.appendChild(navItems[j]);
							if (!hasCurrent && isCurrentItem(navItems[j])) {
								hasCurrent = true;
							}
						}

						desktopList.hidden = cutoff === 0;
						moreDetails.classList.toggle('has-current', hasCurrent);
						moreDetails.open = wasOpen;
					}

					var focusTarget = activeEl;
					if (activeEl === moreSummary && moreDetails.hidden) {
						focusTarget = firstOverflowLink || desktopList.querySelector('a[href]');
					} else if (activeEl && moreList.contains(activeEl) && !moreDetails.open) {
						focusTarget = moreSummary;
					}
					if (focusTarget && document.activeElement !== focusTarget) {
						try {
							focusTarget.focus({ preventScroll: true });
						} catch (err) {
							focusTarget.focus();
						}
					}
				} finally {
					desktopNav.classList.remove('is-measuring');
					desktopNav.classList.add('is-priority-ready');
				}
			};

			var scheduleUpdate = function (force) {
				if (rafId) {
					window.cancelAnimationFrame(rafId);
				}
				rafId = window.requestAnimationFrame(function () {
					rafId = 0;
					updateOverflowNav(Boolean(force));
				});
			};

			updateOverflowNav(true);

			if (typeof window.ResizeObserver === 'function') {
				var navObserver = new window.ResizeObserver(function () {
					scheduleUpdate(false);
				});
				navObserver.observe(desktopNav);
			} else {
				window.addEventListener('resize', function () {
					scheduleUpdate(false);
				}, { passive: true });
			}

			if (document.fonts && document.fonts.ready) {
				document.fonts.ready.then(function () {
					scheduleUpdate(true);
				});
			}
		}
	}

	// 4. Copy the post permalink and announce the result.
	document.querySelectorAll('.single-share').forEach(function (share) {
		var button = share.querySelector('.neon-copy-link');
		var status = share.querySelector('.neon-copy-status');
		var url = button && button.getAttribute('data-url');
		if (!url || !status) {
			return;
		}

		var resetFeedback;
		button.addEventListener('click', async function () {
			var copied = false;
			if (navigator.clipboard && navigator.clipboard.writeText) {
				try {
					await navigator.clipboard.writeText(url);
					copied = true;
				} catch (error) {
					// Fallback below.
				}
			}

			if (!copied && typeof document.execCommand === 'function') {
				var activeElement = document.activeElement;
				var input = document.createElement('textarea');
				input.value = url;
				input.readOnly = true;
				input.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
				document.body.appendChild(input);
				try {
					input.select();
					copied = document.execCommand('copy');
				} catch (error) {
					copied = false;
				} finally {
					input.remove();
					if (activeElement) {
						activeElement.focus({ preventScroll: true });
					}
				}
			}

			status.textContent = button.getAttribute(copied ? 'data-copied' : 'data-failed');
			window.clearTimeout(resetFeedback);
			resetFeedback = window.setTimeout(function () {
				status.textContent = '';
			}, 2500);
		});
		share.hidden = false;
	});

	// 5. Dynamic threaded comments client (compatible with sibling Hugo themes' actionDomain API).
	var commentArea = document.getElementById('comments');
	if (commentArea && commentArea.getAttribute('data-api')) {
		(function initComments(area) {
			var rawApi = (area.getAttribute('data-api') || '').trim();
			var apiBase = rawApi.replace(/\/+$/, '') + '/';
			var postId = area.getAttribute('data-id') || '';
			if (!rawApi || !postId) {
				return;
			}

			var labels = {
				countOne: area.getAttribute('data-count-one') || '%s response',
				countOther: area.getAttribute('data-count-other') || '%s responses',
				reply: area.getAttribute('data-reply') || 'Reply',
				replyTitle: area.getAttribute('data-reply-title') || 'Leave a response',
				replyTo: area.getAttribute('data-reply-to') || 'Reply to %s',
				inReplyTo: area.getAttribute('data-in-reply-to') || 'In reply to %s',
				authorBadge: area.getAttribute('data-author-badge') || 'Author',
				older: area.getAttribute('data-older') || 'Older responses',
				newer: area.getAttribute('data-newer') || 'Newer responses',
				submitting: area.getAttribute('data-submitting') || 'Posting…',
				submit: area.getAttribute('data-submit') || 'Post response',
				success: area.getAttribute('data-success') || 'Response posted.',
				error: area.getAttribute('data-error') || 'Unable to post response. Please try again.',
				required: area.getAttribute('data-required') || 'Please fill in all required fields.',
				loading: area.getAttribute('data-loading') || 'Loading…',
				loadError: area.getAttribute('data-load-error') || 'Unable to load responses.'
			};

			var header = area.querySelector('.comments-header');
			var commentsTitle = header ? header.querySelector('.comments-title') : null;
			var countEl = area.querySelector('.comments-count-meta');
			var jumpWrap = area.querySelector('.comments-jump-wrap');
			var listEl = area.querySelector('.comment-list');
			var navEl = area.querySelector('.comment-navigation');
			var respondEl = document.getElementById('respond');
			var respondHome = area.querySelector('.neon-respond-anchor');
			var replyTitleEl = document.getElementById('reply-title');
			var replyTextEl = replyTitleEl ? replyTitleEl.querySelector('.neon-reply-title-text') : null;
			var cancelBtn = document.getElementById('cancel-comment-reply-link');
			var form = document.getElementById('commentform');
			var parentInput = document.getElementById('comment_parent');
			var noticeEl = area.querySelector('.neon-comment-notice');
			var loadMessage = area.querySelector('[data-comment-load-message]');
			var retryBtn = area.querySelector('[data-comment-load-retry]');
			var authorInput = document.getElementById('author');
			var emailInput = document.getElementById('email');
			var urlInput = document.getElementById('url');
			var contentInput = document.getElementById('comment');
			var submitBtn = document.getElementById('submit');
			var metaCommentLink = document.querySelector('[data-neon-comment-meta]');
			var composerVersion = 0;

			var state = {
				paged: 1,
				total: 0,
				totalPaged: 1,
				loading: false,
				failedPage: null,
				submitting: false
			};

			function showNotice(message, isError) {
				if (!noticeEl) {
					return;
				}
				noticeEl.textContent = message;
				noticeEl.classList.toggle('is-error', Boolean(isError));
				noticeEl.hidden = !message;
			}

			function formatDateText(raw) {
				if (!raw) {
					return '';
				}
				var str = String(raw).trim();
				var m = str.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:[T\s](\d{1,2}):(\d{2}))?/);
				if (m) {
					var mo = m[2].length === 1 ? '0' + m[2] : m[2];
					var da = m[3].length === 1 ? '0' + m[3] : m[3];
					if (m[4] && m[5]) {
						var hr = m[4].length === 1 ? '0' + m[4] : m[4];
						return m[1] + '.' + mo + '.' + da + ' ' + hr + ':' + m[5];
					}
					return m[1] + '.' + mo + '.' + da;
				}
				return str;
			}

			function getCommentId(item) {
				if (item && item.comment_ID !== undefined && item.comment_ID !== null && String(item.comment_ID) !== '') {
					return String(item.comment_ID);
				}
				if (item && item.comment_id !== undefined && item.comment_id !== null && String(item.comment_id) !== '') {
					return String(item.comment_id);
				}
				return '';
			}

			function syncCountUI(total) {
				state.total = Math.max(0, Number(total) || 0);
				var hasAny = state.total > 0;
				area.classList.toggle('has-no-comments', !hasAny);
				if (header) {
					header.hidden = !hasAny;
				}
				if (listEl) {
					listEl.hidden = !hasAny;
				}
				if (countEl) {
					countEl.textContent = formatCount(labels.countOne, labels.countOther, state.total);
				}
				if (jumpWrap) {
					jumpWrap.hidden = state.total <= 2;
				}
				if (metaCommentLink) {
					var metaCountEl = metaCommentLink.querySelector('a');
					if (metaCountEl && hasAny) {
						var mOne = metaCommentLink.getAttribute('data-one') || labels.countOne;
						var mOther = metaCommentLink.getAttribute('data-other') || labels.countOther;
						metaCountEl.textContent = formatCount(mOne, mOther, state.total);
						metaCommentLink.hidden = false;
					} else {
						metaCommentLink.hidden = true;
					}
				}
				// Keep heading hierarchy accurate (h2 when alone, aria-level 3 when Responses h2 is shown).
				if (replyTitleEl) {
					replyTitleEl.setAttribute('aria-level', hasAny ? '3' : '2');
				}
			}

			function restoreReplyForm() {
				if (!respondEl || !respondHome || !respondHome.parentNode) {
					return;
				}
				composerVersion += 1;
				respondHome.parentNode.insertBefore(respondEl, respondHome.nextSibling);
				if (parentInput) {
					parentInput.value = '';
				}
				if (replyTextEl) {
					replyTextEl.textContent = labels.replyTitle;
				}
				if (cancelBtn) {
					cancelBtn.hidden = true;
				}
			}

			function moveReplyForm(commentId, targetArticle, authorName) {
				if (!respondEl || !targetArticle || !targetArticle.parentNode) {
					return;
				}
				composerVersion += 1;
				targetArticle.parentNode.insertBefore(respondEl, targetArticle.nextSibling);
				if (parentInput) {
					parentInput.value = commentId;
				}
				if (replyTextEl) {
					replyTextEl.textContent = labels.replyTo.replace('%s', authorName || '');
				}
				if (cancelBtn) {
					cancelBtn.hidden = false;
				}
				showNotice('', false);
				if (contentInput) {
					contentInput.focus();
				}
			}

			if (cancelBtn) {
				cancelBtn.addEventListener('click', function () {
					restoreReplyForm();
				});
			}

			function getCommentAuthor(item) {
				if (!item) {
					return '';
				}
				return String(item.comment_author_name || item.comment_author || '').trim();
			}

			function collectAuthors(items, map) {
				if (!Array.isArray(items)) {
					return;
				}
				items.forEach(function (it) {
					var id = getCommentId(it);
					var name = getCommentAuthor(it);
					if (id && name) {
						map[id] = name;
					}
					if (Array.isArray(it.children)) {
						collectAuthors(it.children, map);
					}
				});
			}

			function buildCommentNode(item, depth, fallbackParentAuthor, fallbackParentId, authorById) {
				var cid = getCommentId(item);
				var author = getCommentAuthor(item) || 'Anonymous';
				var authorUrl = safeHttpUrl(item.comment_author_url || item.url || '');
				var avatarUrl = safeHttpUrl(item.avatar || '');
				var rawDate = String(item.comment_date || '').trim();
				var children = Array.isArray(item.children) ? item.children : [];
				var isAuthor = item.is_author === true || item.is_author === 1 || item.is_author === '1';
				var rawParentId = item.comment_parent != null ? String(item.comment_parent).trim() : '';
				var parentId = (rawParentId && rawParentId !== '0') ? rawParentId : fallbackParentId;
				var parentAuthor = (parentId && authorById && authorById[parentId]) ? authorById[parentId] : fallbackParentAuthor;

				var li = document.createElement('li');
				li.className = 'neon-comment-item comment' + (children.length > 0 ? ' parent' : '');
				li.setAttribute('data-comment-depth', String(depth));
				if (cid) {
					li.id = 'comment-' + cid;
					li.setAttribute('data-id', cid);
				}

				var article = document.createElement('article');
				article.className = 'neon-comment-body has-avatar' + (isAuthor ? ' is-post-author' : '');
				if (cid) {
					article.id = 'div-comment-' + cid;
				}

				// Avatar
				var avatarWrap = document.createElement('div');
				avatarWrap.className = 'neon-comment-avatar';
				var avatarInner;
				if (avatarUrl) {
					var img = document.createElement('img');
					img.className = 'neon-avatar-img';
					img.src = avatarUrl;
					img.alt = '';
					img.width = 40;
					img.height = 40;
					img.loading = 'lazy';
					img.decoding = 'async';
					avatarInner = img;
				} else {
					var mono = document.createElement('span');
					mono.className = 'neon-comment-avatar--mono';
					mono.setAttribute('aria-hidden', 'true');
					mono.textContent = author.charAt(0).toUpperCase();
					avatarInner = mono;
				}
				if (authorUrl) {
					var avatarLink = document.createElement('a');
					avatarLink.href = authorUrl;
					avatarLink.rel = 'external nofollow ugc noopener noreferrer';
					avatarLink.target = '_blank';
					avatarLink.tabIndex = -1;
					avatarLink.setAttribute('aria-hidden', 'true');
					avatarLink.appendChild(avatarInner);
					avatarWrap.appendChild(avatarLink);
				} else {
					avatarWrap.appendChild(avatarInner);
				}
				article.appendChild(avatarWrap);

				// Main column
				var main = document.createElement('div');
				main.className = 'neon-comment-main';

				var head = document.createElement('header');
				head.className = 'neon-comment-header';

				var authorWrap = document.createElement('div');
				authorWrap.className = 'neon-comment-author-wrap';

				var authorSpan = document.createElement('span');
				authorSpan.className = 'neon-comment-author';
				if (authorUrl) {
					var aLink = document.createElement('a');
					aLink.href = authorUrl;
					aLink.rel = 'external nofollow ugc noopener noreferrer';
					aLink.target = '_blank';
					aLink.textContent = author;
					authorSpan.appendChild(aLink);
				} else {
					authorSpan.textContent = author;
				}
				authorWrap.appendChild(authorSpan);

				if (isAuthor) {
					var seal = document.createElement('span');
					seal.className = 'neon-author-seal';
					seal.textContent = labels.authorBadge;
					authorWrap.appendChild(seal);
				}

				if (depth > 1 && parentAuthor && parentId) {
					var pLink = document.createElement('a');
					pLink.className = 'neon-comment-parent';
					pLink.href = '#comment-' + parentId;
					pLink.setAttribute('aria-label', labels.inReplyTo.replace('%s', parentAuthor));
					pLink.appendChild(createNeonIcon('reply'));
					pLink.appendChild(document.createTextNode(parentAuthor));
					authorWrap.appendChild(pLink);
				}

				head.appendChild(authorWrap);

				var dateLink = document.createElement('a');
				dateLink.className = 'neon-comment-date';
				dateLink.href = cid ? '#comment-' + cid : '#comments';
				var timeEl = document.createElement('time');
				if (rawDate) {
					timeEl.setAttribute('datetime', rawDate);
				}
				timeEl.textContent = formatDateText(rawDate);
				dateLink.appendChild(timeEl);
				head.appendChild(dateLink);

				main.appendChild(head);

				var body = document.createElement('div');
				body.className = 'neon-comment-content';
				body.appendChild(sanitizeCommentFragment(item.comment_content || ''));
				main.appendChild(body);

				if (form && cid && depth < 5) {
					var actions = document.createElement('footer');
					actions.className = 'neon-comment-actions';
					var replyWrap = document.createElement('span');
					replyWrap.className = 'neon-comment-reply';
					var replyBtn = document.createElement('button');
					replyBtn.type = 'button';
					replyBtn.className = 'comment-reply-link';
					replyBtn.textContent = labels.reply;
					replyBtn.addEventListener('click', function () {
						moveReplyForm(cid, article, author);
					});
					replyWrap.appendChild(replyBtn);
					actions.appendChild(replyWrap);
					main.appendChild(actions);
				}

				article.appendChild(main);
				li.appendChild(article);

				if (children.length > 0) {
					var childList = document.createElement('ol');
					childList.className = 'children';
					children.forEach(function (child) {
						childList.appendChild(buildCommentNode(child, depth + 1, author, cid, authorById));
					});
					li.appendChild(childList);
				}

				return li;
			}

			function renderNav() {
				if (!navEl) {
					return;
				}
				navEl.textContent = '';
				if (state.totalPaged <= 1) {
					navEl.hidden = true;
					return;
				}
				navEl.hidden = false;

				var prevWrap = document.createElement('div');
				prevWrap.className = 'nav-previous';
				var prevBtn = document.createElement('button');
				prevBtn.type = 'button';
				prevBtn.className = 'neon-cnav-btn';
				prevBtn.disabled = state.paged >= state.totalPaged;
				prevBtn.appendChild(createNeonIcon('arrow-back'));
				prevBtn.appendChild(document.createTextNode(' ' + labels.older));
				prevBtn.addEventListener('click', function () {
					if (state.paged < state.totalPaged) {
						fetchComments(state.paged + 1, true);
					}
				});
				prevWrap.appendChild(prevBtn);

				var nextWrap = document.createElement('div');
				nextWrap.className = 'nav-next';
				var nextBtn = document.createElement('button');
				nextBtn.type = 'button';
				nextBtn.className = 'neon-cnav-btn';
				nextBtn.disabled = state.paged <= 1;
				nextBtn.appendChild(document.createTextNode(labels.newer + ' '));
				nextBtn.appendChild(createNeonIcon('arrow-forward'));
				nextBtn.addEventListener('click', function () {
					if (state.paged > 1) {
						fetchComments(state.paged - 1, true);
					}
				});
				nextWrap.appendChild(nextBtn);

				navEl.appendChild(prevWrap);
				navEl.appendChild(nextWrap);
			}

			function showLoadMessage(message) {
				if (loadMessage) {
					loadMessage.textContent = message;
					loadMessage.hidden = !message;
				}
			}

			function fetchComments(page, scrollTop) {
				if (state.loading || state.submitting) {
					return;
				}
				state.loading = true;
				if (submitBtn) {
					submitBtn.disabled = true;
				}
				showLoadMessage(labels.loading);
				var query = 'comment/list?paged=' + encodeURIComponent(page) + '&post_id=' + encodeURIComponent(postId);
				window.fetch(apiBase + query)
					.then(function (res) {
						if (!res.ok) {
							throw new Error('HTTP ' + res.status);
						}
						return res.json();
					})
					.then(function (data) {
						if (!data || !Array.isArray(data.results)) {
							throw new Error('Invalid comments response');
						}

						var activeElement = document.activeElement;
						var restoreFocus = (navEl && navEl.contains(activeElement)) || activeElement === retryBtn;
						if (listEl) {
							var authorById = Object.create(null);
							collectAuthors(data.results, authorById);
							var frag = document.createDocumentFragment();
							data.results.forEach(function (item) {
								frag.appendChild(buildCommentNode(item, 1, '', '', authorById));
							});
							restoreReplyForm();
							listEl.textContent = '';
							listEl.appendChild(frag);
						}
						state.paged = page;
						state.totalPaged = Math.max(1, Number(data.total_paged) || 1);
						state.failedPage = null;
						syncCountUI(data.total != null ? data.total : data.results.length);
						renderNav();
						if (retryBtn) {
							retryBtn.hidden = true;
						}
						showLoadMessage('');
						if (restoreFocus) {
							var focusTarget = header && !header.hidden ? commentsTitle : replyTitleEl;
							if (focusTarget) {
								focusTarget.focus({ preventScroll: true });
							}
						}
						if (scrollTop && header && !header.hidden) {
							header.scrollIntoView({ behavior: 'smooth', block: 'start' });
						}
					})
					.catch(function () {
						state.failedPage = page;
						showLoadMessage(labels.loadError);
						if (retryBtn) {
							retryBtn.hidden = false;
						}
					})
					.finally(function () {
						state.loading = false;
						if (submitBtn) {
							submitBtn.disabled = false;
						}
					});
			}

			if (retryBtn) {
				retryBtn.addEventListener('click', function () {
					if (state.failedPage !== null) {
						fetchComments(state.failedPage, true);
					}
				});
			}

			// Recall saved commenter cookies.
			if (authorInput && !authorInput.value) {
				authorInput.value = getCookie('comment_author');
			}
			if (emailInput && !emailInput.value) {
				emailInput.value = getCookie('comment_author_email');
			}
			if (urlInput && !urlInput.value) {
				urlInput.value = getCookie('comment_author_url');
			}

			if (form) {
				if (contentInput) {
					contentInput.addEventListener('input', function () {
						composerVersion += 1;
					});
				}
				form.addEventListener('submit', function (event) {
					event.preventDefault();
					if (state.loading || state.submitting) {
						return;
					}
					var nameVal = authorInput ? authorInput.value.trim() : '';
					var emailVal = emailInput ? emailInput.value.trim() : '';
					var urlVal = urlInput ? urlInput.value.trim() : '';
					var submittedText = contentInput ? contentInput.value : '';
					var bodyVal = submittedText.trim();

					if (!nameVal || !emailVal || !bodyVal || (emailInput && !emailInput.checkValidity())) {
						showNotice(labels.required, true);
						if (!bodyVal && contentInput) {
							contentInput.focus();
						} else if (!nameVal && authorInput) {
							authorInput.focus();
						} else if (emailInput) {
							emailInput.focus();
						}
						return;
					}

					var payload = {};
					var fd = new window.FormData(form);
					fd.forEach(function (val, key) {
						payload[key] = typeof val === 'string' ? val.trim() : val;
					});
					payload.post_id = postId;

					var replyParentId = parentInput ? parentInput.value.trim() : '';
					var submittedVersion = composerVersion;
					state.submitting = true;
					showNotice('', false);
					if (submitBtn) {
						submitBtn.disabled = true;
						submitBtn.value = labels.submitting;
					}

					window.fetch(apiBase + 'comment/insert', {
						method: 'POST',
						headers: { 'Content-Type': 'application/json' },
						body: JSON.stringify(payload)
					})
						.then(function (res) {
							return res.json();
						})
						.then(function (data) {
							if (!data || Number(data.status) !== 200 || !data.data) {
								showNotice((data && data.err) || labels.error, true);
								return;
							}
							var item = data.data;
							var parentLi = replyParentId ? document.getElementById('comment-' + replyParentId) : null;
							var parentAuthorName = '';
							if (parentLi) {
								var pa = parentLi.querySelector('.neon-comment-author');
								parentAuthorName = pa ? pa.textContent.trim() : '';
							}

							var depth = parentLi ? Number(parentLi.getAttribute('data-comment-depth')) + 1 : 1;
							var node = buildCommentNode(item, depth, parentAuthorName, replyParentId, null);
							var composerUnchanged = composerVersion === submittedVersion && contentInput.value === submittedText;
							if (composerUnchanged) {
								restoreReplyForm();
								contentInput.value = '';
							}
							syncCountUI(state.total + 1);
							if (parentLi) {
								var childOl = parentLi.querySelector(':scope > ol.children');
								if (!childOl) {
									childOl = document.createElement('ol');
									childOl.className = 'children';
									parentLi.appendChild(childOl);
								}
								parentLi.classList.add('parent');
								childOl.appendChild(node);
							} else if (listEl) {
								listEl.appendChild(node);
							}

							setCookie('comment_author', nameVal, 30);
							setCookie('comment_author_email', emailVal, 30);
							setCookie('comment_author_url', urlVal, 30);

							showNotice(labels.success, false);
							if (composerUnchanged) {
								node.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
							}
						})
						.catch(function () {
							showNotice(labels.error, true);
						})
						.finally(function () {
							state.submitting = false;
							if (submitBtn) {
								submitBtn.disabled = false;
								submitBtn.value = labels.submit;
							}
						});
				});
			}

			fetchComments(1, false);
		})(commentArea);
	}

	// 6. Static index.json search client.
	var searchRoot = document.querySelector('[data-neon-search]');
	if (searchRoot) {
		(function initSearch(root) {
			var indexUrl = root.getAttribute('data-index') || '/index.json';
			var headingEl = root.querySelector('[data-search-heading]');
			var countEl = root.querySelector('[data-search-count]');
			var headerEl = root.querySelector('.section-header');
			var resultsEl = root.querySelector('[data-search-results]');
			var emptyEl = root.querySelector('[data-search-empty]');
			var formEl = root.querySelector('form.neon-search-form');
			var inputEl = formEl ? formEl.querySelector('input[type="search"]') : null;

			var titleDefault = root.getAttribute('data-title-default') || 'Site Search';
			var titleQuery = root.getAttribute('data-title-query') || 'Results for “%s”';
			var countOne = root.getAttribute('data-count-one') || '%s result found';
			var countOther = root.getAttribute('data-count-other') || '%s results found';
			var statusLabel = root.getAttribute('data-status-label') || 'Status';
			var loadingLabel = root.getAttribute('data-loading') || 'Loading index…';
			var errorLabel = root.getAttribute('data-error') || 'Unable to load the search index. Submit the search to try again.';
			var promptLabel = root.getAttribute('data-prompt') || 'Enter keywords to search the archive.';
			var readLabel = root.getAttribute('data-read-tpl') || '%s min read';
			var wordsOne = root.getAttribute('data-words-one') || '%s word';
			var wordsOther = root.getAttribute('data-words-other') || '%s words';

			var cached = null;
			var pendingFetch = null;
			var queryVersion = 0;

			function escapeRegex(str) {
				return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
			}

			function appendHighlighted(target, text, tokens) {
				var str = String(text || '');
				if (!tokens.length || !str) {
					target.appendChild(document.createTextNode(str));
					return;
				}
				var re = new RegExp('(' + tokens.slice(0, 6).map(escapeRegex).join('|') + ')', 'gi');
				var parts = str.split(re);
				for (var i = 0; i < parts.length; i++) {
					if (!parts[i]) {
						continue;
					}
					if (i % 2 === 1) {
						var mark = document.createElement('mark');
						mark.className = 'search-highlight';
						mark.textContent = parts[i];
						target.appendChild(mark);
					} else {
						target.appendChild(document.createTextNode(parts[i]));
					}
				}
			}

			function buildResultRow(item, tokens) {
				var isStatus = Boolean(item.isStatus);
				var article = document.createElement('article');
				article.className = 'entry-row' + (isStatus ? ' entry-row--status' : '') + (item.thumb ? ' has-thumb' : '');

				var aside = document.createElement('div');
				aside.className = 'entry-row-aside';

				var time = document.createElement('time');
				time.className = 'entry-date';
				if (item.dateISO) {
					time.setAttribute('datetime', item.dateISO);
				}
				time.textContent = item.date || '';

				if (isStatus) {
					var dateA = document.createElement('a');
					dateA.className = 'entry-date';
					dateA.href = item.permalink;
					dateA.appendChild(time);
					aside.appendChild(dateA);

					var markSpan = document.createElement('span');
					markSpan.className = 'entry-status-mark';
					var dot = document.createElement('span');
					dot.className = 'entry-status-dot';
					dot.setAttribute('aria-hidden', 'true');
					var lbl = document.createElement('span');
					lbl.textContent = statusLabel;
					markSpan.appendChild(dot);
					markSpan.appendChild(lbl);
					aside.appendChild(markSpan);
				} else {
					aside.appendChild(time);
					if (item.serial) {
						var ser = document.createElement('span');
						ser.className = 'entry-serial';
						ser.textContent = item.serial;
						aside.appendChild(ser);
					}
				}

				if (item.category) {
					var cat = document.createElement('span');
					cat.className = 'entry-cat';
					cat.textContent = item.category;
					aside.appendChild(cat);
				}

				article.appendChild(aside);

				var main = document.createElement('div');
				main.className = 'entry-row-main';

				if (isStatus) {
					var sBody = document.createElement('div');
					sBody.className = 'entry-status-body';
					var sContent = document.createElement('div');
					sContent.className = 'entry-status-content neon-prose';
					var p = document.createElement('p');
					appendHighlighted(p, item.summary || item.title || '', tokens);
					sContent.appendChild(p);
					sBody.appendChild(sContent);

					var sMeta = document.createElement('div');
					sMeta.className = 'entry-meta-line';
					var sLink = document.createElement('a');
					sLink.href = item.permalink;
					sLink.textContent = item.time || item.date || '';
					sMeta.appendChild(sLink);
					sBody.appendChild(sMeta);
					main.appendChild(sBody);
				} else {
					var h2 = document.createElement('h2');
					h2.className = 'entry-title';
					var link = document.createElement('a');
					link.href = item.permalink;
					appendHighlighted(link, item.title || '', tokens);
					h2.appendChild(link);
					main.appendChild(h2);

					if (item.summary) {
						var ex = document.createElement('div');
						ex.className = 'entry-excerpt';
						var ep = document.createElement('p');
						appendHighlighted(ep, item.summary, tokens);
						ex.appendChild(ep);
						main.appendChild(ex);
					}

					if (item.words || item.readingMinutes) {
						var meta = document.createElement('div');
						meta.className = 'entry-meta-line';
						var wCount = Number(item.words) || 0;
						var mins = Number(item.readingMinutes) || 1;
						var span = document.createElement('span');
						span.textContent =
							formatCount(wordsOne, wordsOther, wCount) +
							' · ' +
							readLabel.replace('%s', String(mins));
						meta.appendChild(span);
						main.appendChild(meta);
					}
				}

				article.appendChild(main);

				if (item.thumb) {
					var thumbUrl = safeHttpUrl(item.thumb);
					if (thumbUrl) {
						var tLink = document.createElement('a');
						tLink.className = 'entry-thumb';
						tLink.href = item.permalink;
						tLink.tabIndex = -1;
						tLink.setAttribute('aria-hidden', 'true');
						var tImg = document.createElement('img');
						tImg.src = thumbUrl;
						tImg.alt = '';
						tImg.loading = 'lazy';
						tImg.decoding = 'async';
						tLink.appendChild(tImg);
						article.appendChild(tLink);
					}
				}

				return article;
			}

			function loadIndex() {
				if (cached) {
					return Promise.resolve(cached);
				}
				if (!pendingFetch) {
					pendingFetch = window.fetch(indexUrl)
						.then(function (res) {
							if (!res.ok) {
								throw new Error('HTTP ' + res.status);
							}
							return res.json();
						})
						.then(function (data) {
							if (!Array.isArray(data)) {
								throw new Error('Invalid search index');
							}
							cached = data;
							return cached;
						})
						.finally(function () {
							pendingFetch = null;
						});
				}
				return pendingFetch;
			}

			function runSearch(rawQuery, pushUrl) {
				var q = String(rawQuery || '').trim();
				var version = ++queryVersion;
				if (pushUrl && window.history && window.history.replaceState) {
					var url = new URL(window.location.href);
					url.searchParams.delete('q');
					if (q) {
						url.searchParams.set('s', q);
					} else {
						url.searchParams.delete('s');
					}
					window.history.replaceState(null, '', url.toString());
				}

				if (headingEl) {
					headingEl.textContent = q ? titleQuery.replace('%s', q) : titleDefault;
				}

				if (headerEl) {
					headerEl.classList.remove('section-header--flush');
				}
				if (resultsEl) {
					resultsEl.textContent = '';
					resultsEl.hidden = true;
				}
				if (emptyEl) {
					emptyEl.hidden = true;
				}

				if (!q) {
					if (countEl) {
						countEl.textContent = promptLabel;
					}
					return;
				}

				if (countEl && !cached) {
					countEl.textContent = loadingLabel;
				}

				loadIndex()
					.then(function (items) {
						if (version !== queryVersion) {
							return;
						}
						var tokens = q.split(/\s+/).filter(Boolean);
						var lowerTokens = tokens.map(function (t) {
							return t.toLowerCase();
						});

						var scored = [];
						items.forEach(function (item) {
							var title = String(item.title || '').toLowerCase();
							var summary = String(item.summary || '').toLowerCase();
							var tags = String(item.tags || '').toLowerCase();
							var cats = String(item.categories || item.category || '').toLowerCase();
							var city = String(item.city || '').toLowerCase();
							var score = 0;

							for (var i = 0; i < lowerTokens.length; i++) {
								var tok = lowerTokens[i];
								var hit = false;
								if (title.indexOf(tok) !== -1) {
									score += 10;
									hit = true;
								}
								if (tags.indexOf(tok) !== -1 || cats.indexOf(tok) !== -1) {
									score += 5;
									hit = true;
								}
								if (summary.indexOf(tok) !== -1 || city.indexOf(tok) !== -1) {
									score += 2;
									hit = true;
								}
								if (!hit) {
									return;
								}
							}
							scored.push({ item: item, score: score });
						});

						scored.sort(function (a, b) {
							if (b.score !== a.score) {
								return b.score - a.score;
							}
							return String(b.item.dateISO || '').localeCompare(String(a.item.dateISO || ''));
						});

						if (countEl) {
							countEl.textContent = formatCount(countOne, countOther, scored.length);
						}

						if (resultsEl && scored.length > 0) {
							var frag = document.createDocumentFragment();
							scored.forEach(function (entry) {
								frag.appendChild(buildResultRow(entry.item, tokens));
							});
							resultsEl.appendChild(frag);
							resultsEl.hidden = false;
						}

						if (headerEl) {
							headerEl.classList.toggle('section-header--flush', scored.length > 0);
						}
						if (emptyEl) {
							emptyEl.hidden = scored.length > 0;
						}
					})
					.catch(function () {
						if (version === queryVersion && countEl) {
							countEl.textContent = errorLabel;
						}
					});
			}

			var debounceId;
			if (formEl && inputEl) {
				formEl.addEventListener('submit', function (event) {
					event.preventDefault();
					window.clearTimeout(debounceId);
					runSearch(inputEl.value, true);
				});
				inputEl.addEventListener('input', function () {
					queryVersion += 1;
					window.clearTimeout(debounceId);
					debounceId = window.setTimeout(function () {
						runSearch(inputEl.value, true);
					}, 160);
				});
			}

			var params = new URLSearchParams(window.location.search);
			var initial = params.get('s') || params.get('q') || '';
			if (inputEl && initial) {
				inputEl.value = initial;
			}
			runSearch(initial, false);
		})(searchRoot);
	}

	// 7. Douban shelf page loader (.db--container[data-api]).
	var dbContainer = document.querySelector('.db--container[data-api]');
	if (dbContainer) {
		(function initDoubanShelf(root) {
			var rawBase = (root.getAttribute('data-api') || '').trim();
			if (!rawBase) {
				return;
			}
			var apiBase = rawBase.replace(/\/+$/, '') + '/';
			var types = [
				{ key: 'movie', label: root.getAttribute('data-type-movie') || 'Movie' },
				{ key: 'book', label: root.getAttribute('data-type-book') || 'Book' },
				{ key: 'music', label: root.getAttribute('data-type-music') || 'Music' },
				{ key: 'game', label: root.getAttribute('data-type-game') || 'Game' },
				{ key: 'drama', label: root.getAttribute('data-type-drama') || 'Drama' }
			];
			var statuses = [
				{ key: 'done', label: root.getAttribute('data-status-done') || 'Done' },
				{ key: 'doing', label: root.getAttribute('data-status-doing') || 'In progress' },
				{ key: 'mark', label: root.getAttribute('data-status-mark') || 'Wish' }
			];
			var loadingText = root.getAttribute('data-loading') || 'Loading…';
			var moreText = root.getAttribute('data-load-more') || 'Load more';
			var errorText = root.getAttribute('data-error') || 'Unable to load the shelf.';
			var retryText = root.getAttribute('data-retry') || 'Try again';
			var emptyText = root.getAttribute('data-empty') || 'No items found.';
			var endText = root.getAttribute('data-end') || 'End of shelf.';

			var state = {
				type: 'movie',
				status: 'done',
				paged: 0,
				loading: false,
				finished: false,
				subjects: []
			};

			var controls = document.createElement('div');
			controls.className = 'db--controls';
			var nav = document.createElement('nav');
			nav.className = 'db--nav';
			var genres = document.createElement('div');
			genres.className = 'db--genres';
			controls.appendChild(nav);
			controls.appendChild(genres);

			var listEl = document.createElement('div');
			listEl.className = 'db--list';

			var footEl = document.createElement('div');
			footEl.className = 'db--foot';
			var statusEl = document.createElement('p');
			statusEl.className = 'db--status';
			statusEl.setAttribute('role', 'status');
			statusEl.tabIndex = -1;
			var moreBtn = document.createElement('button');
			moreBtn.type = 'button';
			moreBtn.className = 'db--load-more';
			moreBtn.hidden = true;
			moreBtn.textContent = moreText;
			footEl.appendChild(statusEl);
			footEl.appendChild(moreBtn);

			root.textContent = '';
			root.appendChild(controls);
			root.appendChild(listEl);
			root.appendChild(footEl);

			var filters = [];

			function addFilterButtons(container, options, field, buttonClass, selectedClass) {
				options.forEach(function (option) {
					var btn = document.createElement('button');
					btn.type = 'button';
					btn.className = buttonClass;
					btn.textContent = option.label;
					btn.addEventListener('click', function () {
						if (state.loading || state[field] === option.key) {
							return;
						}
						state[field] = option.key;
						if (field === 'type') {
							state.status = 'done';
						}
						resetAndLoad();
					});
					container.appendChild(btn);
					filters.push({ button: btn, field: field, key: option.key, selectedClass: selectedClass });
				});
			}

			addFilterButtons(nav, types, 'type', 'db--navItem', 'current');
			addFilterButtons(genres, statuses, 'status', 'db--genreItem', 'is-active');

			function setLoading(loading) {
				state.loading = loading;
				listEl.setAttribute('aria-busy', String(loading));
				moreBtn.setAttribute('aria-disabled', String(loading));
				filters.forEach(function (filter) {
					var selected = state[filter.field] === filter.key;
					filter.button.classList.toggle(filter.selectedClass, selected);
					filter.button.setAttribute('aria-pressed', String(selected));
					filter.button.setAttribute('aria-disabled', String(loading));
				});
			}

			function renderList(subjects) {
				var groups = [];
				var groupMap = Object.create(null);

				subjects.forEach(function (item) {
					var rawDate = String(item.create_time || '');
					var d = new Date(rawDate);
					var yr = isNaN(d.getTime()) ? '—' : String(d.getFullYear());
					var mo = isNaN(d.getTime()) ? '—' : String(d.getMonth() + 1).padStart(2, '0');
					var key = yr + '-' + mo;
					if (!groupMap[key]) {
						groupMap[key] = { year: yr, month: mo, items: [] };
						groups.push(groupMap[key]);
					}
					groupMap[key].items.push(item);
				});

				var frag = document.createDocumentFragment();
				groups.forEach(function (grp) {
					var row = document.createElement('section');
					row.className = 'db--listBydate';

					var stamp = document.createElement('div');
					stamp.className = 'db--titleDate';
					var moEl = document.createElement('div');
					moEl.className = 'db--titleDate__month';
					moEl.textContent = grp.month;
					var yrEl = document.createElement('div');
					yrEl.className = 'db--titleDate__year';
					yrEl.textContent = grp.year;
					stamp.appendChild(moEl);
					stamp.appendChild(yrEl);
					row.appendChild(stamp);

					var grid = document.createElement('div');
					grid.className = 'db--dateList__card';
					grp.items.forEach(function (sub) {
						var card = document.createElement('article');
						card.className = 'db--item' + (state.type === 'music' ? ' db--item__music' : '');
						var href = safeHttpUrl(sub.link || '');
						var posterUrl = safeHttpUrl(sub.poster || '');

						var posterWrap = document.createElement(href ? 'a' : 'div');
						posterWrap.className = 'db--poster';
						if (href) {
							posterWrap.href = href;
							posterWrap.target = '_blank';
							posterWrap.rel = 'external nofollow noopener noreferrer';
							posterWrap.tabIndex = -1;
							posterWrap.setAttribute('aria-hidden', 'true');
						}
						if (posterUrl) {
							var img = document.createElement('img');
							img.className = 'db--image';
							img.src = posterUrl;
							img.alt = '';
							img.referrerPolicy = 'no-referrer';
							img.loading = 'lazy';
							img.decoding = 'async';
							posterWrap.appendChild(img);
						}
						card.appendChild(posterWrap);

						var scoreNum = parseFloat(sub.douban_score);
						var yrText = sub.year && Number(sub.year) > 0 ? String(sub.year) : '';
						if ((!isNaN(scoreNum) && scoreNum > 0) || yrText) {
							var meta = document.createElement('div');
							meta.className = 'db--score';
							if (!isNaN(scoreNum) && scoreNum > 0) {
								var sv = document.createElement('span');
								sv.className = 'db--score-val';
								sv.textContent = String(sub.douban_score);
								meta.appendChild(sv);
							}
							if (!isNaN(scoreNum) && scoreNum > 0 && yrText) {
								meta.appendChild(document.createTextNode('·'));
							}
							if (yrText) {
								var yv = document.createElement('span');
								yv.textContent = yrText;
								meta.appendChild(yv);
							}
							card.appendChild(meta);
						}

						var titleDiv = document.createElement('div');
						titleDiv.className = 'db--title';
						if (href) {
							var a = document.createElement('a');
							a.href = href;
							a.target = '_blank';
							a.rel = 'external nofollow noopener noreferrer';
							a.textContent = String(sub.name || '');
							titleDiv.appendChild(a);
						} else {
							titleDiv.textContent = String(sub.name || '');
						}
						card.appendChild(titleDiv);

						grid.appendChild(card);
					});
					row.appendChild(grid);
					frag.appendChild(row);
				});
				listEl.textContent = '';
				listEl.appendChild(frag);
			}

			function loadPage() {
				var page = state.paged + 1;
				setLoading(true);
				statusEl.hidden = false;
				statusEl.textContent = loadingText;

				var qs = new URLSearchParams({
					paged: String(page),
					type: state.type,
					status: state.status
				});

				window.fetch(apiBase + 'list?' + qs.toString())
					.then(function (res) {
						if (!res.ok) {
							throw new Error('HTTP ' + res.status);
						}
						return res.json();
					})
					.then(function (data) {
						if (!data || !Array.isArray(data.results)) {
							throw new Error('Invalid shelf response');
						}
						var rows = data.results;
						if (rows.length > 0) {
							var subjects = state.subjects.concat(rows);
							renderList(subjects);
							state.subjects = subjects;
							statusEl.hidden = true;
							moreBtn.hidden = false;
							moreBtn.textContent = moreText;
						} else {
							state.finished = true;
							statusEl.textContent = state.subjects.length > 0 ? endText : emptyText;
							statusEl.hidden = false;
							if (document.activeElement === moreBtn) {
								statusEl.focus({ preventScroll: true });
							}
							moreBtn.hidden = true;
						}
						state.paged = page;
					})
					.catch(function () {
						statusEl.textContent = errorText;
						statusEl.hidden = false;
						moreBtn.textContent = retryText;
						moreBtn.hidden = false;
					})
					.finally(function () {
						setLoading(false);
					});
			}

			function resetAndLoad() {
				state.paged = 0;
				state.finished = false;
				state.subjects = [];
				listEl.textContent = '';
				moreBtn.hidden = true;
				loadPage();
			}

			moreBtn.addEventListener('click', function () {
				if (state.loading || state.finished) {
					return;
				}
				loadPage();
			});

			resetAndLoad();
		})(dbContainer);
	}

	// Shared clipboard helper for code blocks.
	async function copyText(text) {
		if (navigator.clipboard && navigator.clipboard.writeText) {
			try {
				await navigator.clipboard.writeText(text);
				return true;
			} catch (error) {
				// Fall through to execCommand.
			}
		}
		if (typeof document.execCommand === 'function') {
			var activeElement = document.activeElement;
			var input = document.createElement('textarea');
			input.value = text;
			input.readOnly = true;
			input.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
			document.body.appendChild(input);
			try {
				input.select();
				return document.execCommand('copy');
			} catch (error) {
				return false;
			} finally {
				input.remove();
				if (activeElement && typeof activeElement.focus === 'function') {
					activeElement.focus({ preventScroll: true });
				}
			}
		}
		return false;
	}

	// 8. Light / Dark Sumi theme toggle (follows prefers-color-scheme unless overridden).
	var themeToggle = document.querySelector('.site-theme-toggle');
	if (themeToggle) {
		var rootEl = document.documentElement;
		var mediaDark = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
		var reducedMotion = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
		var switchTimer;

		var isEffectiveDark = function () {
			var explicit = rootEl.getAttribute('data-neon-theme');
			if (explicit === 'dark') {
				return true;
			}
			if (explicit === 'light') {
				return false;
			}
			return Boolean(mediaDark && mediaDark.matches);
		};

		var syncThemeToggle = function () {
			var dark = isEffectiveDark();
			var label = themeToggle.getAttribute(dark ? 'data-label-light' : 'data-label-dark');
			if (label) {
				themeToggle.setAttribute('aria-label', label);
				themeToggle.setAttribute('title', label);
			}
			themeToggle.setAttribute('aria-pressed', dark ? 'true' : 'false');
		};

		var applyTheme = function (next) {
			rootEl.setAttribute('data-neon-theme', next);
			try {
				window.localStorage.setItem('neon-theme', next);
			} catch (error) {
				// Ignore storage errors in restricted contexts.
			}
			syncThemeToggle();
		};

		themeToggle.addEventListener('click', function (event) {
			var next = isEffectiveDark() ? 'light' : 'dark';
			if (reducedMotion && reducedMotion.matches) {
				applyTheme(next);
				return;
			}

			if (typeof document.startViewTransition === 'function') {
				var rect = themeToggle.getBoundingClientRect();
				var x = event.clientX || (rect.left + rect.width / 2);
				var y = event.clientY || (rect.top + rect.height / 2);
				var endRadius = Math.hypot(
					Math.max(x, window.innerWidth - x),
					Math.max(y, window.innerHeight - y)
				);

				var transition = document.startViewTransition(function () {
					applyTheme(next);
				});

				transition.ready.then(function () {
					rootEl.animate(
						{
							clipPath: [
								'circle(0px at ' + x + 'px ' + y + 'px)',
								'circle(' + endRadius + 'px at ' + x + 'px ' + y + 'px)'
							]
						},
						{
							duration: 420,
							easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
							pseudoElement: '::view-transition-new(root)'
						}
					);
				}).catch(function () {
					// Ignore interrupted transitions from rapid toggling.
				});
				return;
			}

			rootEl.classList.add('neon-theme-switching');
			applyTheme(next);
			window.clearTimeout(switchTimer);
			switchTimer = window.setTimeout(function () {
				rootEl.classList.remove('neon-theme-switching');
			}, 360);
		});

		if (mediaDark) {
			var onSchemeChange = function () {
				syncThemeToggle();
			};
			if (typeof mediaDark.addEventListener === 'function') {
				mediaDark.addEventListener('change', onSchemeChange);
			} else if (typeof mediaDark.addListener === 'function') {
				mediaDark.addListener(onSchemeChange);
			}
		}

		syncThemeToggle();
		themeToggle.hidden = false;
	}

	// 9. Single-post reading progress hairline overlaid on top ink border.
	var progressBar = document.querySelector('.neon-reading-progress-bar');
	var progressTarget = document.querySelector('.single-essay .neon-prose') || document.querySelector('.single-essay');
	if (progressBar && progressTarget) {
		var progressTicking = false;
		var updateReadingProgress = function () {
			var rect = progressTarget.getBoundingClientRect();
			var targetTop = rect.top + window.scrollY;
			var targetBottom = targetTop + rect.height;
			var start = Math.max(0, targetTop - window.innerHeight * 0.2);
			var end = Math.max(start + 1, targetBottom - window.innerHeight * 0.72);
			var ratio = (window.scrollY - start) / (end - start);
			if (window.scrollY <= 2) {
				ratio = 0;
			} else {
				ratio = Math.max(0, Math.min(1, ratio));
			}
			progressBar.style.transform = 'scaleX(' + ratio.toFixed(4) + ')';
		};

		var scheduleProgress = function () {
			if (!progressTicking) {
				progressTicking = true;
				window.requestAnimationFrame(function () {
					updateReadingProgress();
					progressTicking = false;
				});
			}
		};

		window.addEventListener('scroll', scheduleProgress, { passive: true });
		window.addEventListener('resize', scheduleProgress, { passive: true });
		updateReadingProgress();
	}

	// 10. Code block copy button & optional language specimen header.
	var copyLabel = document.body.getAttribute('data-neon-copy') || 'Copy';
	var copiedLabel = document.body.getAttribute('data-neon-copied') || 'Copied';
	var failedLabel = document.body.getAttribute('data-neon-copy-failed') || 'Copy failed';
	var chromaLineNumber = '.line > .ln, :scope > span > span[style*="user-select:none"]';

	document.querySelectorAll('.neon-prose pre').forEach(function (pre) {
		if (pre.closest('.neon-code-block')) {
			return;
		}
		var highlight = pre.closest('.highlight');
		var cell = highlight ? pre.closest('td') : null;
		// Chroma's table layout puts the line number gutter in the first cell.
		if (cell && cell.cellIndex === 0 && cell.nextElementSibling && cell.nextElementSibling.querySelector('pre')) {
			return;
		}
		var code = pre.querySelector('code');
		var rawText = (code ? code.textContent : pre.textContent) || '';
		if (!rawText.trim()) {
			return;
		}

		var wrapper = highlight;
		if (!wrapper) {
			wrapper = document.createElement('div');
			pre.parentNode.insertBefore(wrapper, pre);
			wrapper.appendChild(pre);
		}
		wrapper.classList.add('neon-code-block');

		var lang = (wrapper.getAttribute('data-lang') || pre.getAttribute('data-lang') || (code && code.getAttribute('data-lang')) || '').trim();
		if (!lang) {
			var clsSource = ((code ? code.className : '') + ' ' + pre.className);
			var langMatch = clsSource.match(/(?:^|\s)(?:language|lang)-([a-z0-9+#._-]+)/i);
			if (langMatch && langMatch[1] && langMatch[1].toLowerCase() !== 'plaintext' && langMatch[1].toLowerCase() !== 'text') {
				lang = langMatch[1];
			}
		}

		var btn = document.createElement('button');
		btn.type = 'button';
		btn.className = 'neon-code-copy';
		btn.textContent = copyLabel;
		btn.setAttribute('aria-label', copyLabel);

		var resetTimer;
		btn.addEventListener('click', async function () {
			var copySource = code || pre;
			if (highlight && code && code.querySelector(chromaLineNumber)) {
				copySource = code.cloneNode(true);
				copySource.querySelectorAll(chromaLineNumber).forEach(function (number) {
					number.remove();
				});
			}
			var textToCopy = (copySource.textContent || '').replace(/\n$/, '');
			var ok = await copyText(textToCopy);
			btn.textContent = ok ? copiedLabel : failedLabel;
			btn.classList.toggle('is-copied', ok);
			window.clearTimeout(resetTimer);
			resetTimer = window.setTimeout(function () {
				btn.textContent = copyLabel;
				btn.classList.remove('is-copied');
			}, 2000);
		});

		if (lang) {
			wrapper.classList.add('has-lang');
			var header = document.createElement('div');
			header.className = 'neon-code-header';
			var langEl = document.createElement('span');
			langEl.className = 'neon-code-lang';
			langEl.textContent = lang;
			header.appendChild(langEl);
			header.appendChild(btn);
			wrapper.insertBefore(header, wrapper.firstChild);
		} else {
			wrapper.appendChild(btn);
		}
	});

	// 11. Minimal editorial image lightbox (<dialog>) for prose, image links & plate photography.
	var imagePathRe = /\.(?:avif|webp|png|jpe?g|gif|svg)(?:![^/]+|!\/both\/\d+x\d+(?:\/[^/]+)*)?$/i;
	var zoomItems = [];
	var supportsModal = typeof HTMLDialogElement !== 'undefined' && typeof HTMLDialogElement.prototype.showModal === 'function';
	var zoomCandidates = supportsModal
		? document.querySelectorAll('.neon-prose img, .neon-prose a[href], .single-plate img, .wide-page-plate img, .gears-plate img')
		: [];
	var zoomLabel = document.body.getAttribute('data-neon-zoom') || 'View larger image';
	var imageFailedLabel = document.body.getAttribute('data-neon-image-failed') || 'Image could not be loaded.';

	function isImageLink(link) {
		if (!link || !link.href) {
			return false;
		}
		if (link.target || link.hasAttribute('data-no-zoom') || link.hasAttribute('download')) {
			return false;
		}
		var protocol = (link.protocol || '').toLowerCase();
		if (protocol !== 'http:' && protocol !== 'https:') {
			return false;
		}
		return imagePathRe.test(link.pathname || '');
	}

	function isUnmodifiedClick(event) {
		return !event.defaultPrevented && event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
	}

	function bindZoomTrigger(trigger, index) {
		trigger.addEventListener('click', function (event) {
			if (!isUnmodifiedClick(event) || (trigger.tagName === 'A' && !isImageLink(trigger))) {
				return;
			}
			event.preventDefault();
			openLightbox(index, trigger);
		});
	}

	zoomCandidates.forEach(function (node) {
		if (node.tagName === 'A') {
			if (
				node.querySelector('img') ||
				node.closest('.neon-mixtape, .doulist-item, .doulist-post, .avatar, .page-links, .neon-code-block') ||
				!isImageLink(node)
			) {
				return;
			}

			var linkCaption = (node.getAttribute('title') || node.textContent || '').trim();
			var linkIndex = zoomItems.length;

			zoomItems.push({
				img: null,
				link: node,
				src: node.href,
				alt: linkCaption,
				caption: linkCaption
			});

			node.classList.add('neon-zoom-link');
			if (!node.getAttribute('aria-label') && !node.textContent.trim()) {
				node.setAttribute('aria-label', linkCaption ? zoomLabel + ': ' + linkCaption : zoomLabel);
			}

			bindZoomTrigger(node, linkIndex);
			return;
		}

		var img = node;
		if (img.hasAttribute('data-no-zoom') || img.closest('.neon-mixtape, .doulist-item, .doulist-post, .avatar')) {
			return;
		}
		var parentLink = img.closest('a[href]');
		var fullSrc = '';
		if (parentLink) {
			if (parentLink.dataset.neonZoomBound === '1' || !isImageLink(parentLink)) {
				return;
			}
			fullSrc = parentLink.href;
		}
		var w = img.naturalWidth || img.getAttribute('width') || img.clientWidth || 0;
		if (!parentLink && w > 0 && Number(w) < 96) {
			return;
		}

		var figure = img.closest('figure');
		var captionEl = figure ? figure.querySelector('figcaption, .wp-caption-text') : null;
		var caption = (captionEl ? captionEl.textContent : img.getAttribute('alt') || '').trim();
		var itemIndex = zoomItems.length;

		zoomItems.push({
			img: img,
			link: parentLink,
			src: fullSrc || img.currentSrc || img.src,
			alt: img.getAttribute('alt') || '',
			caption: caption
		});

		var accessibleLabel = caption ? zoomLabel + ': ' + caption : zoomLabel;
		var trigger = parentLink;

		img.classList.add('neon-zoomable');
		if (parentLink) {
			parentLink.dataset.neonZoomBound = '1';
			parentLink.classList.add('neon-zoom-link');
			if (!parentLink.getAttribute('aria-label') && !parentLink.textContent.trim() && !(img.getAttribute('alt') || '').trim()) {
				parentLink.setAttribute('aria-label', accessibleLabel);
			}
		} else {
			var mediaEl = img.parentElement && img.parentElement.tagName === 'PICTURE' ? img.parentElement : img;
			var btnTrigger = document.createElement('button');
			btnTrigger.type = 'button';
			btnTrigger.className = 'neon-zoom-trigger';
			btnTrigger.setAttribute('aria-label', accessibleLabel);
			mediaEl.parentNode.insertBefore(btnTrigger, mediaEl);
			btnTrigger.appendChild(mediaEl);
			trigger = btnTrigger;
		}

		bindZoomTrigger(trigger, itemIndex);
	});

	var lightboxDialog = null;
	var lightboxImg = null;
	var lightboxError = null;
	var lightboxOriginal = null;
	var lightboxStatus = null;
	var lightboxMeta = null;
	var lightboxCaption = null;
	var lightboxNav = null;
	var lightboxCount = null;
	var lightboxIndex = 0;
	var lightboxOpener = null;

	function ensureLightbox() {
		if (lightboxDialog) {
			return lightboxDialog;
		}
		var closeText = document.body.getAttribute('data-neon-close') || 'Close';
		var prevLabel = document.body.getAttribute('data-neon-prev') || 'Previous image';
		var nextLabel = document.body.getAttribute('data-neon-next') || 'Next image';

		var dialog = document.createElement('dialog');
		dialog.className = 'neon-lightbox';
		dialog.setAttribute('aria-label', closeText);

		var closeBtn = document.createElement('button');
		closeBtn.type = 'button';
		closeBtn.className = 'neon-lightbox-close';
		closeBtn.textContent = closeText;
		closeBtn.addEventListener('click', function () {
			dialog.close();
		});

		var stage = document.createElement('div');
		stage.className = 'neon-lightbox-stage';

		var img = document.createElement('img');
		img.className = 'neon-lightbox-img';
		img.alt = '';

		var error = document.createElement('div');
		error.className = 'neon-lightbox-error';
		error.hidden = true;

		var errorMessage = document.createElement('p');
		errorMessage.className = 'neon-lightbox-error-message';
		errorMessage.textContent = imageFailedLabel;
		errorMessage.setAttribute('aria-hidden', 'true');

		var original = document.createElement('a');
		original.className = 'neon-lightbox-original';
		original.textContent = document.body.getAttribute('data-neon-open-original') || 'Open original image';
		original.hidden = true;
		original.addEventListener('click', function (event) {
			if (isUnmodifiedClick(event)) {
				dialog.close();
			}
		});
		error.appendChild(errorMessage);
		error.appendChild(original);

		var status = document.createElement('p');
		status.className = 'screen-reader-text';
		status.setAttribute('role', 'status');

		var meta = document.createElement('div');
		meta.className = 'neon-lightbox-meta';

		var caption = document.createElement('p');
		caption.className = 'neon-lightbox-caption';

		var nav = document.createElement('div');
		nav.className = 'neon-lightbox-nav';

		var prevBtn = document.createElement('button');
		prevBtn.type = 'button';
		prevBtn.className = 'neon-lightbox-btn';
		prevBtn.setAttribute('aria-label', prevLabel);
		prevBtn.appendChild(createNeonIcon('arrow-back'));
		prevBtn.addEventListener('click', function () {
			showLightboxItem(lightboxIndex - 1);
		});

		var count = document.createElement('span');
		count.className = 'neon-lightbox-count';

		var nextBtn = document.createElement('button');
		nextBtn.type = 'button';
		nextBtn.className = 'neon-lightbox-btn';
		nextBtn.setAttribute('aria-label', nextLabel);
		nextBtn.appendChild(createNeonIcon('arrow-forward'));
		nextBtn.addEventListener('click', function () {
			showLightboxItem(lightboxIndex + 1);
		});

		nav.appendChild(prevBtn);
		nav.appendChild(count);
		nav.appendChild(nextBtn);
		meta.appendChild(caption);
		meta.appendChild(nav);
		stage.appendChild(img);
		stage.appendChild(error);
		stage.appendChild(meta);
		dialog.appendChild(closeBtn);
		dialog.appendChild(stage);
		dialog.appendChild(status);

		dialog.addEventListener('click', function (event) {
			if (event.target === dialog || event.target === lightboxImg) {
				dialog.close();
			}
		});

		dialog.addEventListener('keydown', function (event) {
			if (zoomItems.length > 1) {
				if (event.key === 'ArrowLeft') {
					event.preventDefault();
					showLightboxItem(lightboxIndex - 1);
				} else if (event.key === 'ArrowRight') {
					event.preventDefault();
					showLightboxItem(lightboxIndex + 1);
				}
			}
		});

		dialog.addEventListener('close', function () {
			if (dialog.open) {
				return;
			}
			document.body.classList.remove('neon-lightbox-open');
			if (lightboxOpener && typeof lightboxOpener.focus === 'function') {
				lightboxOpener.focus({ preventScroll: true });
			}
			lightboxOpener = null;
		});

		document.body.appendChild(dialog);
		lightboxDialog = dialog;
		lightboxImg = img;
		lightboxError = error;
		lightboxOriginal = original;
		lightboxStatus = status;
		lightboxMeta = meta;
		lightboxCaption = caption;
		lightboxNav = nav;
		lightboxCount = count;
		return dialog;
	}

	function showLightboxItem(index) {
		if (zoomItems.length === 0) {
			return;
		}
		lightboxIndex = (index + zoomItems.length) % zoomItems.length;
		var item = zoomItems[lightboxIndex];
		var src = item.link ? item.link.href : (item.img ? (item.img.currentSrc || item.img.src || item.src) : item.src);

		if (lightboxError.contains(document.activeElement)) {
			lightboxDialog.querySelector('.neon-lightbox-close').focus({ preventScroll: true });
		}
		lightboxError.hidden = true;
		lightboxOriginal.hidden = true;
		lightboxOriginal.removeAttribute('href');
		lightboxStatus.textContent = '';

		// Each item has its own request and event target, including when the modal is reopened.
		var img = document.createElement('img');
		img.className = 'neon-lightbox-img';
		img.alt = item.alt;
		var showError = function () {
			img.hidden = true;
			if (/^https?:\/\//i.test(src)) {
				lightboxOriginal.href = src;
				lightboxOriginal.hidden = false;
			}
			lightboxError.hidden = false;
			lightboxStatus.textContent = imageFailedLabel;
		};
		img.addEventListener('error', function () {
			if (img === lightboxImg && lightboxDialog.open) {
				showError();
			}
		});
		lightboxImg.replaceWith(img);
		lightboxImg = img;
		if (src) {
			img.src = src;
		} else {
			showError();
		}

		var hasCaption = Boolean(item.caption);
		lightboxCaption.textContent = item.caption;
		lightboxCaption.hidden = !hasCaption;

		var hasMultiple = zoomItems.length > 1;
		lightboxNav.hidden = !hasMultiple;
		if (hasMultiple) {
			var pad = function (n) { return n < 10 ? '0' + n : String(n); };
			lightboxCount.textContent = pad(lightboxIndex + 1) + ' / ' + pad(zoomItems.length);
		}
		lightboxMeta.hidden = !hasCaption && !hasMultiple;
	}

	function openLightbox(index, opener) {
		var dialog = ensureLightbox();
		showLightboxItem(index);
		if (!dialog.open) {
			lightboxOpener = opener || document.activeElement;
			dialog.showModal();
			dialog.scrollTop = 0;
			document.body.classList.add('neon-lightbox-open');
		}
	}
})();
