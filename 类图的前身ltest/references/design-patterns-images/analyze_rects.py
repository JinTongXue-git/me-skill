import re
import glob

def parse_translate(transform):
    """从 transform 属性提取 translate 偏移"""
    if not transform:
        return 0.0, 0.0
    m = re.search(r'translate\(([\d.-]+)[ ,]([\d.-]+)\)', transform)
    if m:
        return float(m.group(1)), float(m.group(2))
    return 0.0, 0.0

def extract_large_rects(svg_path):
    """用栈处理嵌套 transform，提取所有 rect 的绝对坐标"""
    with open(svg_path, 'r', encoding='utf-8', errors='ignore') as f:
        content = f.read()
    # 移除换行使标签连续(简化解析)
    # 逐标签扫描, 维护 transform 栈
    tokens = re.findall(r'<g\b[^>]*?(?:/>|>)|</g>|<rect\b[^>]*?/>', content)
    stack = [(0.0, 0.0)]
    rects = []
    for tok in tokens:
        if tok.startswith('<g'):
            if tok.endswith('/>'):
                # 自闭合 g(少见)
                ox, oy = parse_translate(tok)
                stack.append((stack[-1][0] + ox, stack[-1][1] + oy))
            else:
                ox, oy = parse_translate(tok)
                stack.append((stack[-1][0] + ox, stack[-1][1] + oy))
        elif tok == '</g>':
            if len(stack) > 1:
                stack.pop()
        elif tok.startswith('<rect'):
            w = re.search(r'width=["\']([\d.]+)', tok)
            h = re.search(r'height=["\']([\d.]+)', tok)
            x = re.search(r'(?:x|x:absolute)=["\']([\d.-]+)', tok)
            y = re.search(r'(?:y|y:absolute)=["\']([\d.-]+)', tok)
            if w and h:
                rw = float(w.group(1)); rh = float(h.group(1))
                rx = float(x.group(1)) if x else 0
                ry = float(y.group(1)) if y else 0
                abs_x = stack[-1][0] + rx
                abs_y = stack[-1][1] + ry
                rects.append((abs_x, abs_y, rw, rh))
    return rects

for svg in sorted(glob.glob('*.svg')):
    rects = extract_large_rects(svg)
    # 类框通常是较大的 rect, 过滤掉太小的装饰
    big = [r for r in rects if r[2] > 80 and r[3] > 40]
    # 按面积排序, 取前若干(类框)
    big.sort(key=lambda r: r[2]*r[3], reverse=True)
    # 去重: 太接近的视为同一框
    unique = []
    for r in big:
        if not any(abs(r[0]-u[0])<5 and abs(r[1]-u[1])<5 for u in unique):
            unique.append(r)
    # 估算类框数量: 大于某个面积的
    print(f"\n=== {svg} ===")
    print(f"  总rect: {len(rects)} | 大rect(>80x40): {len(big)} | 去重后: {len(unique)}")
    # 按 y 然后 x 排序展示
    for r in sorted(unique[:18], key=lambda c: (round(c[1]/80), round(c[0]/80))):
        print(f"    y={r[1]:7.0f} x={r[0]:7.0f}  {r[2]:6.0f} x {r[3]:5.0f}")
