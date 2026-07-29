# 存储与分发

---

## Step 1: 最终产物压缩打包

```bash
cd /workspace

# 排除 wget 日志中的临时文件
find {project}-docs-{version}/logs -name '*.tmp' -delete 2>/dev/null

# 打包为 tar.gz（保留权限和符号链接）
tar -czf {project}-docs-{version}.tar.gz \
  --exclude='.DS_Store' \
  {project}-docs-{version}/

# 或打包为 zip（Windows 兼容）
zip -r {project}-docs-{version}.zip {project}-docs-{version}/ \
  -x '*.DS_Store'
```

---

## Step 2: 本地服务器 MIME 配置

部分文档的字体文件（`.woff2`、`.ttf`）在本地 HTTP 服务器中可能因 MIME 类型缺失导致加载失败。

### 2.1 Python HTTP Server（快速方案）

```bash
# Python 3 默认服务器已正确处理大多数 MIME 类型
python3 -m http.server 8888
```

### 2.2 Nginx 配置（生产方案）

```nginx
server {
    listen 8080;
    server_name localhost;
    root /workspace/{project}-docs-{version}/reference/{domain-dir};

    # 字体 MIME 类型
    types {
        application/font-woff2 woff2;
        application/font-woff woff;
        application/x-font-ttf ttf;
        application/vnd.ms-fontobject eot;
        font/opentype otf;
        image/svg+xml svg svgz;
    }

    # 启用 gzip 压缩
    gzip on;
    gzip_types text/html text/css application/javascript application/json;

    # 缓存静态资源
    location ~* \.(css|js|woff2?|ttf|png|jpg|svg|ico)$ {
        expires 30d;
        add_header Cache-Control "immutable";
    }
}
```

---

## Step 3: 增量更新机制

利用 `wget --mirror` 的 `-N`（时间戳同步）特性，支持版本升级时只下载变更文件。

### 3.1 首次完整爬取

```bash
wget --mirror -N --page-requisites --convert-links \
  --adjust-extension --no-parent --domains={docs-domain} \
  -P /workspace/{project}-docs-{new-version}/reference \
  {新版文档URL}
```

### 3.2 后续增量更新

```bash
# 在已有镜像目录上重新执行 wget，-N 会跳过未变更的文件
wget --mirror -N --page-requisites --convert-links \
  --adjust-extension --no-parent --domains={docs-domain} \
  -P /workspace/{project}-docs-{new-version}/reference \
  {新版文档URL} \
  2>&1 | tee -a logs/wget-incremental.log
```

### 3.3 版本差异对比

```bash
# 对比两个版本的文件差异
diff -r {project}-docs-{old-version}/reference \
      {project}-docs-{new-version}/reference \
  --brief --exclude='*.log' | head -30

# 统计变更文件数
diff -r {project}-docs-{old-version}/reference \
      {project}-docs-{new-version}/reference \
  --brief | wc -l
```

---

## Step 4: 爬取日志归档

保留 wget 的完整输出日志，便于事后排查。

```bash
# 日志已通过 tee 保存到 logs/ 目录
ls -lh /workspace/{project}-docs-{version}/logs/

# 从日志中提取失败/跳过的 URL
grep -E 'failed|ERROR|404|403|timeout' \
  /workspace/{project}-docs-{version}/logs/wget-*.log \
  | grep -oP 'https?://[^ ]+' | sort -u
```

---

## Step 5: README 模板更新

每次爬取或版本更新后，更新 README 中的版本信息：

```bash
cat >> /workspace/{project}-docs-{version}/README.md << 'EOF'

## 更新历史

| 日期 | 版本 | 变更文件数 | 备注 |
|------|------|-----------|------|
| {日期} | {版本} | {数字} | 首次完整爬取 |
EOF
```
