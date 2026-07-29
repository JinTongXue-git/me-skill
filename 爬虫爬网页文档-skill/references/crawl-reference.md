# 参考文档爬取流程

适用于保存官方参考文档（Reference / Guide / Manual），如 Spring AI Reference、Redis Docs、Nginx Docs。

---

## Step 1: 确认起始 URL 与站点分析

从用户提供的官网链接出发，确认文档根路径：

```
Spring AI:  https://docs.spring.io/spring-ai/reference/2.0/
Redis:      https://redis.io/docs/latest/
Nginx:      https://nginx.org/en/docs/
Java:       https://docs.oracle.com/javase/8/docs/
```

### 1.1 重定向预检测

> 302 重定向会导致 `--no-parent` 误拦截合法页面，必须先检测。

```bash
curl -sIL {起始URL} | grep -E 'HTTP/|Location:'
```

若 302 重定向到无版本号路径，直接使用重定向后的 URL 作为起始点。

### 1.2 站点技术栈识别

```bash
# 下载首页并检测框架标记
curl -s {起始URL} | grep -oP '(Docusaurus|VuePress|Antora|MkDocs|Hexo|next|nuxt)' | head -1

# 检测是否为 SPA（CSR）
curl -s {起始URL} | grep -oP 'data-has-hydrated="[^"]*"'
```

| 框架 | 处理方式 |
|---|---|
| Antora / MkDocs / Hexo（静态） | 标准 wget 即可 |
| Docusaurus（SSR） | wget + 检查 `_next` 或 `assets` 路径 |
| VuePress（SSR） | wget + 检查 `.vuepress` 资源路径 |
| 纯 SPA（CSR） | 需先渲染或使用 sitemap.xml |

### 1.3 sitemap.xml 利用（推荐）

> sitemap.xml 包含完整页面列表，比 wget 递归发现更全面。

```bash
# 检查是否存在 sitemap.xml
curl -s {站点根URL}/sitemap.xml | head -20

# 若存在，提取所有页面 URL 供 wget 使用
curl -s {站点根URL}/sitemap.xml \
  | grep -oP '<loc>\K[^<]+' \
  | grep -v '/blog/' \
  > /tmp/sitemap-urls.txt
```

---

## Step 2: 执行爬取

### 2.1 标准爬取命令

```bash
mkdir -p /workspace/{project}-docs-{version}/{reference,logs}

wget \
  --mirror \
  --page-requisites \
  --convert-links \
  --adjust-extension \
  --no-parent \
  --domains={docs-domain} \
  --timeout=30 \
  --tries=3 \
  -P /workspace/{project}-docs-{version}/reference \
  {起始URL} \
  2>&1 | tee /workspace/{project}-docs-{version}/logs/wget-reference.log
```

### 2.2 反爬对抗参数

若标准爬取被拦截，逐步添加以下参数：

```bash
# 绕过 robots.txt 拦截
--execute robots=off

# 伪装 User-Agent（避免被 CDN/Cloudflare 拦截）
--user-agent="Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"

# HTTPS 证书容错（老旧站点自签名证书）
--no-check-certificate

# 限速防封（避免触发 WAF 频率限制）
--limit-rate=200k

# 请求间隔（模拟人类浏览）
--wait=0.5 --random-wait
```

### 2.3 参数速查表

| 参数 | 作用 | 原子性编号 |
|---|---|---|
| `--mirror` | 等价于 `-r -N -l inf`，递归镜像整个站点 | #1 |
| `--page-requisites` | 下载页面引用的 CSS、JS、图片、字体等资源 | #4 |
| `--convert-links` | 将 HTML 中的绝对链接转为本地相对链接 | #8 |
| `--adjust-extension` | 为无扩展名的 URL 自动补 `.html` | #9 |
| `--no-parent` | 不爬取父目录，限制范围 | #11 |
| `--domains` | 限制只爬指定域名，防止扩散 | #12 |
| `-e robots=off` | 绕过 robots.txt 拦截 | #1-new |
| `--user-agent` | 伪装浏览器 UA，绕过 CDN 拦截 | #2-new |
| `--no-check-certificate` | HTTPS 证书容错 | #3-new |
| `--limit-rate` | 限速防封 | #4-new |
| `--wait` + `--random-wait` | 请求间隔防 WAF | #5-new |
| `-P` | 指定输出目录前缀 | - |

---

## Step 3: 清理与去重

爬取完成后，常出现以下残留，需要清理：

### 3.1 删除其他版本目录

官网导航常包含版本切换器，wget 会跟随链接爬取旧版本：

```bash
cd /workspace/{project}-docs-{version}/reference

# 列出所有疑似版本目录，人工确认后删除
find . -maxdepth 5 -type d -regex '.*/1\.[0-9].*' -o -regex '.*-SNAPSHOT'
find . -maxdepth 5 -type d -name '2.0-SNAPSHOT'

# 确认后删除
rm -rf ./docs.spring.io/spring-ai/reference/1.0
rm -rf ./docs.spring.io/spring-ai/reference/1.1-SNAPSHOT
```

### 3.2 删除跨项目污染

某些官网（如 Spring）的导航栏会链接到兄弟项目文档：

```bash
rm -rf ./docs.spring.io/spring-framework
rm -rf ./docs.spring.io/spring-boot
```

### 3.3 删除追踪/广告脚本

```bash
rm -rf ./docs.spring.io/cdn-cgi
rm -rf ./**/onetrust*
```

### 3.4 版本锁定验证

```bash
# 确认无目标版本之外的内容混入
find . -name 'index.html' -path '*/reference/*' \
  | xargs grep -l '{目标版本号}' | head -5
```

---

## Step 4: 检查死链与 404 页面

```bash
cd /workspace/{project}-docs-{version}/reference

# 查找包含 404 字样的 HTML 文件（官网死链）
grep -rl '404 Not Found' . --include='*.html' 2>/dev/null

# 对找到的每个文件，用 curl 验证官网当前状态
curl -s -o /dev/null -w "%{http_code}" https://docs.spring.io/.../xxx.html

# 若官网返回 200 但本地文件含 404 → 爬取时服务器临时异常，重新下载
# 若官网返回 404 → 官网本身的死链，保留或删除均可
```

---

## Step 5: 生成 README

```bash
cat > /workspace/{project}-docs-{version}/README.md << 'EOF'
# {Project} 官方文档离线镜像

- **版本**: {version}
- **官网来源**: {起始URL}
- **爬取时间**: $(date +%Y-%m-%d)
- **内容**: Reference 文档 + API 文档
- **适用场景**: 无网环境查阅、历史版本留存

## 目录结构

- `reference/` — 参考文档（概念、指南、教程）
- `api/` — API 文档（Javadoc / OpenAPI）
- `logs/` — 爬取日志归档

## 本地使用方式

```bash
cd /workspace/{project}-docs-{version}/reference
cd {domain-dir}/... && python3 -m http.server 8080
# 浏览器访问 http://localhost:8080
```
EOF
```
