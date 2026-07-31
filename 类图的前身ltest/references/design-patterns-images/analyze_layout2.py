import re
import glob

def parse_translate(t):
    if not t:
        return 0.0, 0.0
    m = re.search(r'translate\(([\d.-]+)[ ,]([\d.-]+)\)', t)
    return (float(m.group(1)), float(m.group(2))) if m else (0.0, 0.0)

def extract(svg):
    content = open(svg, 'r', encoding='utf-8', errors='ignore').read()
    # 矩形
    rects = []
    gstack = [(0.0, 0.0)]
    # 用位置感知的方式: 先切出所有 g 开/闭和 rect/line
    toks = re.findall(r'<g\b[^>]*?(?:/>|>)|</g>|<rect\b[^>]*?/>|<line\b[^>]*?/>', content)
    for tok in toks:
        if tok.startswith('<g'):
            ox, oy = parse_translate(tok)
            gstack.append((gstack[-1][0] + ox, gstack[-1][1] + oy))
        elif tok == '</g>':
            if len(gstack) > 1:
                gstack.pop()
        elif tok.startswith('<rect'):
            w = re.search(r'width=["\']([\d.-]+)', tok)
            h = re.search(r'height=["\']([\d.-]+)', tok)
            x = re.search(r'x=["\']([\d.-]+)', tok)
            y = re.search(r'y=["\']([\d.-]+)', tok)
            if w and h:
                rw = float(w.group(1)); rh = float(h.group(1))
                rx = (float(x.group(1)) if x else 0) + gstack[-1][0]
                ry = (float(y.group(1)) if y else 0) + gstack[-1][1]
                rects.append((rx, ry, rw, rh))
        elif tok.startswith('<line'):
            x1 = re.search(r'x1=["\']([\d.-]+)', tok)
            y1 = re.search(r'y1=["\']([\d.-]+)', tok)
            x2 = re.search(r'x2=["\']([\d.-]+)', tok)
            y2 = re.search(r'y2=["\']([\d.-]+)', tok)
            if x1 and y1 and x2 and y2:
                rects.append(('L', float(x1.group(1))+gstack[-1][0], float(y1.group(1))+gstack[-1][1],
                                 float(x2.group(1))+gstack[-1][0], float(y2.group(1))+gstack[-1][1]))
    return rects

def get_class_boxes(rects):
    boxes = [r for r in rects if isinstance(r, tuple) and len(r) == 4 and 100 < r[2] < 480 and 50 < r[3] < 200]
    uniq = []
    for b in sorted(boxes, key=lambda c: c[0] + c[1]):
        if not any(abs(b[0] - u[0]) < 8 and abs(b[1] - u[1]) < 8 for u in uniq):
            uniq.append(b)
    return uniq

def get_lines(rects):
    return [r for r in rects if isinstance(r, tuple) and r and r[0] == 'L']

summary = []
for svg in sorted(glob.glob('*.svg')):
    rects = extract(svg)
    boxes = get_class_boxes(rects)
    lines = get_lines(rects)
    if not boxes:
        print(f"{svg}: 无类框")
        continue
    v = h = 0
    for L, x1, y1, x2, y2 in lines:
        dx = abs(x2 - x1); dy = abs(y2 - y1)
        if dy > dx * 1.3:
            v += 1
        elif dx > dy * 1.3:
            h += 1
    ys = sorted(b[1] for b in boxes)
    levels = []
    cur = []
    for y in ys:
        if not cur or abs(y - cur[-1]) < 90:
            cur.append(y)
        else:
            levels.append(cur); cur = [y]
    if cur:
        levels.append(cur)
    xs = sorted(b[0] for b in boxes)
    cols = []
    cur = []
    for x in xs:
        if not cur or abs(x - cur[-1]) < 120:
            cur.append(x)
        else:
            cols.append(cur); cur = [x]
    if cur:
        cols.append(cur)
    summary.append((svg, len(boxes), len(levels), len(cols), v, h))
    print(f"{svg}: 类框={len(boxes):2d} 层级={len(levels)} 列={len(cols)} 纵线={v:2d} 横线={h:2d}")

print("\n=== 汇总(23种) ===")
if summary:
    print(f"平均类框: {sum(s[1] for s in summary)/len(summary):.1f}")
    print(f"平均垂直层级: {sum(s[2] for s in summary)/len(summary):.1f}")
    print(f"平均水平列: {sum(s[3] for s in summary)/len(summary):.1f}")
    print(f"总纵线/横线: {sum(s[4] for s in summary)} / {sum(s[5] for s in summary)}")
    print(f"纵线占比: {sum(s[4] for s in summary)/(sum(s[4] for s in summary)+sum(s[5] for s in summary))*100:.0f}%")
