# 质量校验与修复

爬取完成后，必须在**本地 HTTP 服务器环境**中验证文档的可用性。

---

## Step 1: 启动本地 HTTP 服务器

```bash
cd /workspace/{project}-docs-{version}/reference/{domain-dir}
python3 -m http.server 8888

# 浏览器访问 http://localhost:8888
# 逐一点击左侧导航栏、内部链接、版本切换器，确认无 404
```

> 不要直接用 `file://` 协议打开 HTML。某些文档的 JS/CSS 路径在 `file://` 下会失效。

---

## Step 2: HTML 结构完整性校验

### 2.1 文件截断检测

```bash
# 检查所有 HTML 文件是否以 </html> 正常闭合
find . -name '*.html' | while read f; do
  if ! tail -5 "$f" | grep -q '</html>'; then
    echo "TRUNCATED: $f"
  fi
done
```

### 2.2 文件大小异常检测

```bash
# 查找 0 字节文件（下载失败）
find . -name '*.html' -empty

# 查找超大文件（>10MB，可能是误下载的二进制）
find . -name '*.html' -size +10M
```

### 2.3 内容哈希比对

```bash
# 随机抽样 5-10 个页面，与在线版本做 MD5 比对
for page in index.html concepts.html getting-started.html; do
  local_md5=$(md5sum "$page" | awk '{print $1}')
  remote_md5=$(curl -s "https://docs.example.com/$page" | md5sum | awk '{print $1}')
  [ "$local_md5" != "$remote_md5" ] && echo "MISMATCH: $page"
done
```

---

## Step 3: 资源引用完整性检查

### 3.1 CSS 引用检查

```bash
# 从所有 HTML 提取 <link> 和 <style> 中的 url() 引用
find . -name '*.html' | while read f; do
  grep -oP '(href|src|url)\(\K[^")\s]+' "$f" \
    | grep -E '\.(css|woff|woff2|ttf|png|jpg|svg|ico|js)' \
    | grep -v '^https\?://' \
    | while read ref; do
        dir=$(dirname "$f")
        target="$dir/$ref"
        [ ! -f "$target" ] && echo "MISSING: $ref (from $f)"
      done
done | sort -u
```

### 3.2 JS 依赖链检查

```bash
# 从 HTML 提取 <script src> 链，验证 jQuery 等依赖加载顺序
find . -name '*.html' -path '*/api/*' | head -3 | while read f; do
  echo "=== $f ==="
  grep -oP '<script[^>]+src="\K[^"]+' "$f"
done
```

---

## Step 4: 导航栏完整性检查

```bash
cd /workspace/{project}-docs-{version}/reference/{domain-dir}

python3 << 'PY'
import os, re, glob

nav_links = set()
for html in glob.glob('**/*.html', recursive=True):
    with open(html, 'r', encoding='utf-8', errors='ignore') as f:
        content = f.read()
    for m in re.finditer(r'<a[^>]+href="([^"]+)"', content):
        href = m.group(1)
        if not href.startswith('http') and not href.startswith('#'):
            nav_links.add(href)

missing = []
for link in sorted(nav_links):
    target = os.path.normpath(link)
    if not os.path.exists(target):
        missing.append(link)

print(f"总导航链接数: {len(nav_links)}")
print(f"缺失文件数: {len(missing)}")
for m in missing[:20]:
    print(f"  MISSING: {m}")
PY
```

---

## Step 5: 常见离线问题与修复

### 问题 1：CSS/JS 加载失败（页面无样式）

**原因**: `--convert-links` 未正确转换某些动态生成的路径。

```bash
# 用 sed 修复路径
sed -i 's|../../../../../stylesheet.css|../../stylesheet.css|g' ./api/org/.../Class.html
```

### 问题 2：字体图标显示为方块

**原因**: Font Awesome 等图标字体使用了 CDN 绝对路径。

```bash
# 1. 检查字体文件是否存在
find . -name '*.woff*' -o -name '*.ttf' | head -10

# 2. 若缺失，从 CDN 下载
wget -P ./assets/fonts/ \
  "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/4.7.0/fonts/fontawesome-webfont.woff2"

# 3. 修改 CSS 中的 @font-face src 为本地相对路径
sed -i 's|https://cdnjs.cloudflare.com/.../fonts/|../../assets/fonts/|g' ./assets/css/*.css
```

### 问题 3：图片缺失（显示裂图）

**原因**: 图片使用了跨域绝对 URL。

```bash
# 提取所有外部图片 URL
grep -roP 'https?://[^"'\''>]+\.(png|jpg|jpeg|svg|gif)' . --include='*.html' \
  | sort -u > /tmp/missing-images.txt

# 逐一下载
cat /tmp/missing-images.txt | while read url; do
  filename=$(basename "$url")
  wget -q -O "./_images/$filename" "$url"
done

# 批量替换 HTML 中的外部图片 URL 为本地路径
cat /tmp/missing-images.txt | while read url; do
  filename=$(basename "$url")
  find . -name '*.html' -exec sed -i "s|$url|_images/$filename|g" {} \;
done
```

### 问题 4：搜索功能不可用

**原因**: Algolia DocSearch、Lunr.js 等外部搜索服务。

**结论**: 搜索功能**无法离线修复**，属于可接受的限制。文档正文和导航不受影响。

---

## Step 6: 生成验证报告

```bash
cat > /workspace/{project}-docs-{version}/VERIFY.md << EOF
# 离线验证报告

- **验证时间**: $(date +%Y-%m-%d)
- **总文件数**: $(find /workspace/{project}-docs-{version} -type f | wc -l)
- **HTML 文件数**: $(find /workspace/{project}-docs-{version} -name '*.html' | wc -l)
- **资源文件数**: $(find /workspace/{project}-docs-{version} ! -name '*.html' -type f | wc -l)
- **0字节文件数**: $(find /workspace/{project}-docs-{version} -empty | wc -l)
- **截断文件数**: (手动填写)
- **本地服务器测试**: http://localhost:8888 可正常访问
- **搜索功能**: 不可用（依赖外部 Algolia/Lunr 服务）
- **已知缺失/限制**: (逐项填写)
EOF
```
