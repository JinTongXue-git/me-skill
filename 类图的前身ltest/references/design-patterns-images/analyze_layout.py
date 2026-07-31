import re
import glob

def extract_classes(svg_path):
    """提取SVG中的类节点: 找包含 rect + text 的 g 组, 返回 (label, x, y, w, h)"""
    with open(svg_path, 'r', encoding='utf-8', errors='ignore') as f:
        content = f.read()

    classes = []
    g_blocks = re.findall(r'<g\b[^>]*?>(.*?)</g>', content, re.DOTALL)
    for block in g_blocks:
        rects = re.findall(r'<rect\b[^>]*?/>', block)
        texts = re.findall(r'<text\b[^>]*?>(.*?)</text>', block, re.DOTALL)
        if len(rects) >= 1 and len(texts) >= 1:
            max_w = max_h = 0
            bx = by = 0
            for r in rects:
                w = re.search(r'width=["\']([\d.]+)', r)
                h = re.search(r'height=["\']([\d.]+)', r)
                x = re.search(r'(?:x|x:absolute)=["\']([\d.-]+)', r)
                y = re.search(r'(?:y|y:absolute)=["\']([\d.-]+)', r)
                if w and h:
                    rw = float(w.group(1)); rh = float(h.group(1))
                    if rw * rh > max_w * max_h:
                        max_w, max_h = rw, rh
                        bx = float(x.group(1)) if x else 0
                        by = float(y.group(1)) if y else 0
            label = ''
            for t in texts:
                t_clean = re.sub(r'<[^>]+>', '', t).strip()
                if t_clean:
                    label = t_clean
                    break
            if label and max_w > 30:
                classes.append([label, bx, by, max_w, max_h])
    return classes

results = {}
for svg in sorted(glob.glob('*.svg')):
    try:
        classes = extract_classes(svg)
        results[svg] = classes
    except Exception as e:
        results[svg] = [['ERROR: ' + str(e), 0, 0, 0, 0]]

for svg, classes in results.items():
    if classes and classes[0][0].startswith('ERROR'):
        print(f"{svg}: {classes[0][0]}")
        continue
    with open(svg, 'r', encoding='utf-8', errors='ignore') as f:
        head = f.read(3000)
    w = re.search(r'width=["\']([\d.]+)px', head)
    h = re.search(r'height=["\']([\d.]+)px', head)
    cw = float(w.group(1)) if w else 0
    ch = float(h.group(1)) if h else 0
    print(f"\n=== {svg} ===")
    print(f"  画布: {cw:.0f} x {ch:.0f}px | 类节点数: {len(classes)}")
    xs = sorted(set(round(c[1] / 100) * 100 for c in classes))
    print(f"  X坐标聚集(每100px): {xs}")
    # 打印每个类的位置(前12个)
    for c in sorted(classes, key=lambda x: (round(x[2] / 100), round(x[1] / 100)))[:14]:
        print(f"    y={c[2]:6.0f} x={c[1]:6.0f} {c[3]:5.0f}x{c[4]:4.0f}  {c[0][:30]}")
