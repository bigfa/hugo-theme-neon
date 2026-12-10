# Neon for Hugo

A minimalist, Japanese magazine and book-page inspired Hugo theme for long-form essays and quiet daily notes. Ported faithfully from the WordPress **Neon** theme.

- **Zero frameworks & zero npm builds**: pure native Go templates, handcrafted CSS bundled via Hugo Pipes (`Concat | minify | fingerprint`), and lightweight progressive-enhancement vanilla JS.
- **No external font CDNs**: clean native sans-serif stack with tabular numerals and optional monospace date/index metadata (`fontPreset = "mono-meta"`).
- **WCAG AA paper palettes & Sumi dark mode**: `washi` (`#f7f5f0`, default), `shiro` (`#ffffff`), and `asagi` (`#f2f4f3`), each paired with a matching Sumi ink-paper dark palette (`colorScheme = "auto" | "light" | "dark"`), zero-FOUC header toggle, vermilion `#9e3b33` / `#db6d62` seal accents, and `1px` hairline rules.
- **Editorial features**: lead essay spread or yearly index catalog (`homeLayout`), homepage pinned/sticky posts (`weight: 1`, `sticky: true`, `pinned: true`, or `top: true`), consecutive essay serial numbers (`No. 001`), `memo` / `status` short-note stream with smart folding, top hairline reading progress bar on essays, sticky numbered TOC rail (`01` / `01.1`), paper-tuned Chroma syntax highlighting with copy button, native `<dialog>` editorial image lightbox, author bio colophon, related reading (`01–04`), Priority+ desktop overflow menu (`More ▾`), inline SVG SNS icons (11 networks + RSS), copy-link button, RTL support, and print stylesheet.
- **Compatible out of the box** with `actionDomain` threaded comments (`GET comment/list`, `POST comment/insert`), zero-dependency static `index.json` search, `{{< link "slug" >}}` post embed cards, Douban link cards & shelf (`dbAPIBase`), multilingual setups, and `gears`/`links`/`archives`/`about`/`now` page layouts.
- **Thumbnail CDN rules**: built-in responsive `1x/2x` `srcset` URL rewriting for Upyun, Qiniu, Alibaba Cloud OSS, Tencent Cloud COS, or custom templates.

## Quick Start

Requires **Hugo Extended `>= 0.158.0`** (tested on `v0.165.0`).

Preview locally without altering `hugo.toml`:

```bash
hugo server --theme neon
```

Or enable permanently in `config/_default/hugo.toml`:

```toml
theme = "neon"

[outputs]
  home = ["HTML", "JSON", "RSS"]
  page = ["HTML"]
```

## Configuration (`params.toml`)

```toml
# Appearance
paperTone = "washi"            # "washi" | "shiro" | "asagi"
colorScheme = "auto"           # "auto" | "light" | "dark"
showThemeToggle = true         # Show quiet light/dark toggle in header
accentColor = "#9e3b33"        # 3- or 6-digit hex
fontPreset = "system"          # "system" | "mono-meta"
verticalMark = "随笔札记"       # Set "" to hide wide-screen vertical margin mark
tagline = ""                   # Short subtitle shown next to site title
footerNote = ""                # Optional Markdown note below copyright

# Homepage & Lists
mainSections = ["post", "memo"]
homeLayout = "editorial"       # "editorial" | "index"
homeIntro = ""                 # Optional opening Markdown intro on page 1
showLeadPost = true
showExcerpts = true
showThumbs = true
fallbackFirstImage = true      # Use first prose <img> when cover/image is unset
useDefaultCover = false        # Set true to fall back to defaultCover
showSerialNum = true

# Single Essays
showSingleCover = true         # Show cover plate above body (auto-skips section-cascaded & inline duplicates)
toc = true
showAuthor = true
authorName = "bigfa"
authorDescription = "computer loser"
authorAvatar = "https://example.com/avatar.jpg"
authorURL = ""
showRelatedPosts = true

# Comments (REST API compatible with sibling Hugo themes)
actionDomain = "https://v.wpista.com/"
# Leave actionDomain/commentDomain empty and override layouts/partials/comments-custom.html
# to plug in Giscus, Waline, Disqus, etc.

# Search & Douban
search = true
dbAPIBase = "https://dbapi.wpista.com/"

# Footer Social Links (11 inline stroke SVG icons + RSS)
footer_sns = true
showRssLink = true
github = "https://github.com/username"
twitter = "https://x.com/username"   # or x = "..."
instagram = ""
threads = ""
telegram = ""
mastodon = ""
bluesky = ""
weibo = ""
douban = ""
bilibili = ""
email = ""

# Optional Thumbnail CDN Processing (1x/2x srcset)
[thumbCDN]
  provider = "none"            # "none" | "upyun" | "qiniu" | "oss" | "cos" | "custom"
  hosts = ["static.example.com", "*.cdn.example.com"]
  upyunSep = "!"               # "!" | "-" | "_"
  quality = 82                 # 40–100
  webp = true
  # customRule = "{url}?w={w}&h={h}&q={q}"
```

## Structured Data

Neon adds Schema.org HTML Microdata automatically. Pages identify the site and their canonical URLs, and posts in `mainSections` include `BlogPosting` metadata. Post metadata uses the displayed headline and body, publication and modification dates when available, the displayed cover, and the author shown in the author card. Use `authorName` and `authorURL` in site params, or `author` and `authorURL` in a post’s front matter, to set the author’s details.

Set `microdata = false` in `params.toml` to disable Neon’s Microdata output.

## Page Layouts

Set `layout:` in any page under `content/<lang>/page/`:

- `archives` — Editorial chronological catalogue (`Year → Month`) with 2×2 statistics, typographic year jump strip, collapsible category/tag drawer, 12-month activity dots, sculptural sticky month rail, and open-paper two-column washi almanac folio (single-post months expand full-width).
- `categories` — Open-paper three-column photographic specimen grid (also powers `/cats/` taxonomy index), showing category `cover`/`image` (or latest post image / letterpress monogram fallback), subtle 1px proportional share hairline, and latest essay link.
- `links` — Open-paper three-column editorial blogroll (`友人帐`) with typographic group jump bar, single-layer square avatar or monogram seal (`蔵書印`), whole-item clickability, and independent RSS links. Supports `.Params.links` (flat or with `.group`), `.Params.linkGroups`, `data/links.yaml`, and standard Markdown unordered lists.
- `search` — Client-side instant search powered by localized `index.json` (`?s=` / `?q=`).
- `gears` — Matted 4:3 product plate grid driven by `.Params.faves` (`title`, `cover`, `brand`, `cat`).
- `movies` — Douban shelf backed by `params.dbAPIBase`.
- `about` — Asymmetric profile page with optional 4:5 portrait plate (`cover`) and colophon facts.
- `now` — Living `/now` page with automatic freshness indicator.
- `wide` — Full `--neon-sheet` width custom page tailored for maps, Douban embeds, galleries, and wide layouts (supports optional `eyebrow` front matter).
- `page` (default) — Minimal single page.

### Category post cards

Set `card: true` in a category term’s `_index.md`, such as `content/categories/travel/_index.md` or `content/zh-cn/categories/travel/_index.md` on a multilingual site:

```yaml
---
title: Travel
card: true
---
```

Cards use two columns on wider screens and one on phones. They use the existing pagination, `showThumbs`, `fallbackFirstImage`, and `showExcerpts` settings. Farallon’s `layout: travel` and a migrated WordPress `_card: 1` also enable cards. Set `card: false` to override either legacy setting and follow `homeLayout`.

### Custom pagination

Site templates can paginate their own collections in the `main` block. To use that paginator for Neon's canonical and Open Graph URLs, initialize it in `neon-pagination` and use `.Paginator` in `main`:

```go-html-template
{{ define "neon-pagination" }}
  {{- $featured := where .page.Site.RegularPages "Params.featured" true -}}
  {{- .state.Set "paginator" (.page.Paginate $featured 6) -}}
{{ end }}

{{ define "main" }}
  {{- range .Paginator.Pages }}
    <p><a href="{{ .RelPermalink }}">{{ .Title }}</a></p>
  {{- end }}
{{ end }}
```

## Shortcodes & Render Hooks

- `{{< link "slug" >}}` — Renders an internal article card from a content path or a unique front matter `slug` in the current language. Use a content path such as `/post/travel` to distinguish pages that share a slug. The card includes a date, a serial number, an optional cover thumbnail, and a description or short preview of the source text.
- Douban subject links (`https://{movie,book,music}.douban.com/subject/{id}`) automatically fetch metadata via `dbAPIBase` using safe `try (resources.GetRemote ...)` (gracefully falling back to ordinary links when offline).

## Built-in Languages

`en`, `zh-cn`, `zh-tw`, `ja` (all keys are namespaced `neon_*` to avoid conflicts with site-level `i18n/` files).

## License

MIT
