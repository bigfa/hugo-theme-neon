# Changelog

本文件记录 Neon Hugo 主题的各版本主要变更。

版本格式遵循 [Semantic Versioning](https://semver.org/)，更新日志格式参考 [Keep a Changelog](https://keepachangelog.com/zh-CN/)。

## [1.0.1] - 2026-12-12

### 变更与修复

- **多语言翻译（i18n）全量对齐 WordPress 版 `v1.0.1`**：
  - 全面统一 `i18n/zh-cn.yaml`、`i18n/zh-tw.yaml` 与 `i18n/ja.yaml` 的书刊编辑部口径与标点规范（如 `随笔手帖`、`检 / 寻`、`页首`、`短记`、`篇目索引`、`选录 · 置顶`、`卷首 · 新篇`、`展卷阅读`、`目次`、`文章回响 / 回响 / 写一则`、`此处尚未落墨`、`归档索引`、`友链 / 友站連結`、`创刊`、`最近更新`、双省略号 `……` 与直角引号 `「」` 等）。
  - 补全 `i18n/ja.yaml` 漏译的 `neon_typeset_with`（`Neon 組版`），修正 `neon_empty`（`該当なし`）；补全 `zh-cn` / `zh-tw` 中 `neon_updated_years_ago` 缺失的「超过 / 超過」修饰词，并统一繁体用语（`行動裝置導覽`、`網站統計`、`歸檔`、`電子郵件`）。
  - 同步统一 Hugo 独有评论提示与搜索加载状态文案的术语及省略号规范。
  - 从全部四个语言文件中清理 4 个已不再被模板使用的冗余 key（`neon_read_more`、`neon_min_short`、`neon_category_count`、`neon_year`）。
- **样式清理**：
  - 移除 `assets/css/main.css` 中未定义列数的多余 `.neon-prose .wp-block-gallery { display: grid; }` 规则。
  - 补充 `.neon-prose a:has(> img)` / `a:has(> picture)` 去下边框规则，避免带链接图片底部出现文字链接下划线。

### 文档

- 新增 `Changelog.md` 版本更新日志，并更新 `theme.toml` 版本号至 `1.0.1`。

## [1.0.0] - 2026-12-11

### 新增

- **核心视觉与排版**：日式杂志与书页留白风格的极简 Hugo 主题，零前端框架、零外部字体 CDN 依赖，内置和纸米白（Washi）、纯白（Shiro）、微青道林（Asagi）三套纸色方案、深浅色平滑切换、自定义点缀色、自托管 Open Sans 字体与 RTL 排版支持。
- **阅读与列表版式**：支持「杂志随笔流」与「纯粹目录表」双首页版式、置顶文章支持、按分类独立开启卡片列表、`status` 状态短记样式、自动文章目次（TOC）、单篇文章其他语言版本切换条、CJK 混排字数与阅读时长统计。
- **交互与增强**：原生无障碍 `<dialog>` 图片灯箱（同时支持文内图片与指向图片的文字链接）、Chroma 代码高亮与一键复制、响应式页眉自动「更多 ▾」溢出收纳、客户端 JSON 全站搜索、外置评论接口集成、常用图床 CDN 缩略图规则（又拍云 / 七牛云 / 阿里云 OSS / 腾讯云 COS / 自定义模板）与 Schema.org 微数据输出。
- **独立页面模板**：内置文章归档、分类索引、关于、友情链接、近况（`/now`）、器物（Gears）、书影音（Shelf）、站内检索与宽幅页面模板。
- **国际化**：内置 `en`、`zh-cn`、`zh-tw`、`ja` 四套语言包。
