# API 文档爬取流程

适用于保存 Javadoc、OpenAPI、TypeDoc 等 API 参考文档。

---

## Step 1: 确认 API 文档 URL 与下载渠道

### 1.1 优先检查打包下载

```bash
# Maven Central Javadoc jar
curl -sI \
  "https://repo1.maven.org/maven2/org/{group}/{artifact}/{version}/{artifact}-{version}-javadoc.jar" \
  | head -1

# 若返回 200，直接下载并解压
wget -O javadoc.jar \
  "https://repo1.maven.org/maven2/.../{artifact}-{version}-javadoc.jar"
mkdir -p api && unzip javadoc.jar -d api/
```

> 注意：`-javadoc.jar` 通常只包含**单个模块**的 API。多模块项目优先爬官网聚合版。

### 1.2 已部署的 HTML Javadoc

```
Spring AI:  https://docs.spring.io/spring-ai/docs/2.0.0-RC2/api/
Java SE:    https://docs.oracle.com/javase/8/docs/api/
```

---

## Step 2: 执行爬取

```bash
mkdir -p /workspace/{project}-docs-{version}/api
mkdir -p /workspace/{project}-docs-{version}/logs

wget \
  --mirror \
  --page-requisites \
  --convert-links \
  --adjust-extension \
  --no-parent \
  --domains={docs-domain} \
  --timeout=30 \
  --tries=3 \
  -P /workspace/{project}-docs-{version}/api \
  {API文档URL} \
  2>&1 | tee /workspace/{project}-docs-{version}/logs/wget-api.log
```

---

## Step 3: Javadoc 特有资源检查

Javadoc 站点结构高度规律，重点检查以下资源是否完整：

```bash
cd /workspace/{project}-docs-{version}/api/{domain-dir}/...

# 核心样式文件
ls stylesheet.css
ls script.js

# jQuery（现代 Javadoc 依赖）
ls script-dir/jquery-*.min.js
ls script-dir/jquery-ui.min.js
ls script-dir/jquery-ui.min.css

# 图标资源
ls resources/glass.png
ls resources/x.png

# 类索引页
ls allclasses-index.html
ls allpackages-index.html
```

若任何文件缺失 → 爬取不完整，需重新执行 wget。

---

## Step 4: 资源加载深度保障

### 4.1 CSS 链式引用

```bash
# 检查 CSS 中的 @import 是否有未下载的远程样式表
grep -r '@import' . --include='*.css' \
  | grep -oP 'url\(\K[^)]+' \
  | grep '^https\?://' \
  | sort -u
```

### 4.2 Preload 资源

```bash
# 检查 HTML 中的 preload/preconnect 声明
grep -r 'rel="preload"' . --include='*.html' \
  | grep -oP 'href="\K[^"]+' \
  | while read url; do
      # 跳过外部 URL，只检查本地资源
      if [[ "$url" != http* ]]; then
        file=$(echo "$url" | sed 's|\.\./||g')
        [ ! -f "$file" ] && echo "MISSING preload: $url"
      fi
    done
```

### 4.3 SVG sprite 外部引用

```bash
# 检查 SVG 中 use xlink:href 引用的外部 symbol
grep -r 'xlink:href' . --include='*.svg' \
  | grep -oP 'xlink:href="\K[^"]+'
```

### 4.4 非 UTF-8 编码检测

```bash
# 检查 HTML 声明的字符编码
grep -r 'charset=' . --include='*.html' \
  | grep -v 'UTF-8\|utf-8' \
  | head -10
```

若存在非 UTF-8 文件（如 ISO-8859-1），需在本地服务器中正确配置编码。

### 4.5 双主题 CSS 完整性

```bash
# Docusaurus 等框架支持暗色/亮色切换，检查两套主题 CSS 是否存在
grep -r 'data-theme' . --include='*.css' -l | head -5
find . -name '*.css' -path '*dark*' -o -name '*.css' -path '*light*'
```

### 4.6 多语言版本处理

```bash
# 检查是否包含多语言子目录
find . -maxdepth 3 -type d -regex '\./(en|zh|ja|ko|de|fr)/' | head -10
```

---

## Step 5: 离线路径修复

Javadoc 的某些资源路径可能指向外部域名。检查并修复：

```bash
# 查找指向外部域名的资源引用
grep -r 'https://' . --include='*.html' --include='*.css' \
  | grep -v '{目标域名}' \
  | head -20

# 第三方外链（GitHub、Maven Central 等）原样保留，不修改
# 仅修复指向图片/字体/CSS 的外部资源引用
```
