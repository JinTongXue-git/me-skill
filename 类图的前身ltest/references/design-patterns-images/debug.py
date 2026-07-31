import re, glob
def parse_translate(t):
    if not t: return 0.0,0.0
    m=re.search(r'translate\(([\d.-]+)[ ,]([\d.-]+)\)',t)
    return (float(m.group(1)),float(m.group(2))) if m else (0.0,0.0)
svg="05-单例模式-Singleton.svg"
content=open(svg,encoding='utf-8',errors='ignore').read()
toks=re.findall(r'<g\b[^>]*?(?:/>|>)|</g>|<rect\b[^>]*?/>',content)
stack=[(0.0,0.0)]; rects=[]
for tok in toks:
    if tok.startswith('<g'):
        ox,oy=parse_translate(tok); stack.append((stack[-1][0]+ox,stack[-1][1]+oy))
    elif tok=='</g>':
        if len(stack)>1: stack.pop()
    elif tok.startswith('<rect'):
        w=re.search(r'width=["\']([\d.-]+)',tok); h=re.search(r'height=["\']([\d.-]+)',tok)
        x=re.search(r'x=["\']([\d.-]+)',tok); y=re.search(r'y=["\']([\d.-]+)',tok)
        if w and h:
            rw=float(w.group(1)); rh=float(h.group(1))
            rx=float(x.group(1))+stack[-1][0] if x else stack[-1][0]
            ry=float(y.group(1))+stack[-1][1] if y else stack[-1][1]
            rects.append((rx,ry,rw,rh))
print(f"共找到 {len(rects)} 个rect:")
for r in sorted(rects,key=lambda c:c[2]*c[3],reverse=True):
    print(f"  x={r[0]:8.1f} y={r[1]:8.1f} w={r[2]:7.1f} h={r[3]:7.1f}  area={r[2]*r[3]:.0f}  {'[类框?]' if 100<r[2]<450 and 50<r[3]<180 else ''}")
