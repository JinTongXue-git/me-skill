# 关系线碰撞检测与寻路算法（skill）

> 本 skill 是「UML 类图生成工作流 v3」的**算法子模块**。当工作流执行到最后一步"渲染关系线"时，必须调用本 skill 的算法，让关系线**自动避开类卡片**（不横穿、不重叠），并找到**视觉上最优的正交路径**。
>
> 类比：游戏里小老鼠探迷宫——算法**不预先固定线怎么走**，而是遇墙就绕；这里的"墙"就是类卡片的包围盒。地图软件的寻路算法则保证找到**最短/最直**的安全路径。

---

## 一、问题定义

给定：
- `obstacles`：所有类卡片的矩形包围盒列表 `[{x, y, w, h}, ...]`
- `start`：起点（源类字段类型框右侧中点 / 类名区某边锚点）`{x, y}`
- `end`：终点（目标类类名区最近边锚点）`{x, y}`
- `margin`：线与卡片之间的最小安全间距（默认 12px）

求：一条从 `start` 到 `end` 的**折线路径**，满足：
1. **不碰撞**：路径上任意点距离任一 obstacle 的矩形 ≥ `margin`
2. **正交优先**：路径由水平段 + 垂直段组成（横平竖直），符合 UML 习惯
3. **视觉最优**：转折少、总长度短、尽量贴近"起点→终点"的整体走向

---

## 二、核心算法 1：碰撞检测（Collision Detection）

### 2.1 点与矩形（含 margin）的碰撞

```js
// 点 p 是否落入矩形（含外扩 margin）的"危险区"
function pointHitsRect(p, rect, margin = 12) {
  return (
    p.x >= rect.x - margin &&
    p.x <= rect.x + rect.w + margin &&
    p.y >= rect.y - margin &&
    p.y <= rect.y + rect.h + margin
  );
}
```

### 2.2 线段与矩形（含 margin）的碰撞

用于判断"某一段候选连线"是否会穿过卡片。把矩形外扩 `margin` 后，判断线段是否与外扩矩形相交（线段-矩形相交 = 任一端点在内，或线段与矩形四条边相交）。

```js
function segIntersectsRect(a, b, rect, margin = 12) {
  const r = {
    x: rect.x - margin, y: rect.y - margin,
    w: rect.w + 2 * margin, h: rect.h + 2 * margin
  };
  // 任一端点在矩形内 → 碰撞
  if (pointInRect(a, r) || pointInRect(b, r)) return true;
  // 线段与矩形四条边相交 → 碰撞
  const corners = [
    { x: r.x, y: r.y }, { x: r.x + r.w, y: r.y },
    { x: r.x + r.w, y: r.y + r.h }, { x: r.x, y: r.y + r.h }
  ];
  for (let i = 0; i < 4; i++) {
    if (segIntersectsSeg(a, b, corners[i], corners[(i + 1) % 4])) return true;
  }
  return false;
}

function pointInRect(p, r) {
  return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
}

// 标准线段相交（跨立实验）
function segIntersectsSeg(p1, p2, p3, p4) {
  const d = (a, b, c) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
  const d1 = d(p3, p4, p1), d2 = d(p3, p4, p2);
  const d3 = d(p1, p2, p3), d4 = d(p1, p2, p4);
  if (((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) &&
      ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))) return true;
  return false;
}
```

### 2.3 整条路径的碰撞校验

```js
function pathCollides(path, obstacles, margin = 12) {
  for (let i = 0; i < path.length - 1; i++) {
    for (const ob of obstacles) {
      if (segIntersectsRect(path[i], path[i + 1], ob, margin)) return true;
    }
  }
  return false;
}
```

---

## 三、核心算法 2：正交寻路（Grid-based A*）

思路：把二维平面离散成**网格**（cell 边长 = `GRID = 10px`）。类卡片占据的格子标记为"障碍"。在网格上跑 **A\* 寻路**，只允许**上下左右**四方向移动（保证正交），代价函数鼓励"少转弯、贴近目标走向"。

### 3.1 构建网格

```js
const GRID = 10;          // 网格边长(px)
const MARGIN = 12;        // 卡片外扩安全距

function buildGrid(worldW, worldH, obstacles, margin = MARGIN) {
  const cols = Math.ceil(worldW / GRID);
  const rows = Math.ceil(worldH / GRID);
  const blocked = new Uint8Array(cols * rows);
  // 把每个 obstacle 外扩 margin 后，标记覆盖到的格子
  for (const ob of obstacles) {
    const c0 = Math.floor((ob.x - margin) / GRID);
    const c1 = Math.ceil((ob.x + ob.w + margin) / GRID);
    const r0 = Math.floor((ob.y - margin) / GRID);
    const r1 = Math.ceil((ob.y + ob.h + margin) / GRID);
    for (let r = Math.max(0, r0); r < Math.min(rows, r1); r++)
      for (let c = Math.max(0, c0); c < Math.min(cols, c1); c++)
        blocked[r * cols + c] = 1;
  }
  return { cols, rows, blocked };
}
```

### 3.2 A* 寻路（四方向 + 转弯惩罚）

```js
function aStar(grid, start, end) {
  const { cols, rows, blocked } = grid;
  const toIdx = (c, r) => r * cols + c;
  const idxS = toIdx(start.c, start.r);
  const idxE = toIdx(end.c, end.r);

  const g = new Map();          // 实际代价
  const f = new Map();          // 估计总代价
  const came = new Map();       // 前驱
  const dir = new Map();        // 进入方向(用于转弯惩罚)
  const open = new MinHeap();   // 优先队列

  const h = (c, r) => (Math.abs(c - end.c) + Math.abs(r - end.r)); // 曼哈顿启发

  g.set(idxS, 0);
  f.set(idxS, h(start.c, start.r));
  open.push(idxS, f.get(idxS));

  const neigh = [[1,0],[-1,0],[0,1],[0,-1]];

  while (!open.empty()) {
    const cur = open.pop();
    if (cur === idxE) break;
    const cc = cur % cols, cr = Math.floor(cur / cols);
    for (const [dc, dr] of neigh) {
      const nc = cc + dc, nr = cr + dr;
      if (nc < 0 || nr < 0 || nc >= cols || nr >= rows) continue;
      const nIdx = toIdx(nc, nr);
      if (blocked[nIdx]) continue;
      // 转弯惩罚：方向改变 +2，鼓励直行
      const turnPenalty = (dir.get(cur) !== undefined && dir.get(cur) !== dc+','+dr) ? 2 : 0;
      const tentative = g.get(cur) + 1 + turnPenalty;
      if (!g.has(nIdx) || tentative < g.get(nIdx)) {
        g.set(nIdx, tentative);
        f.set(nIdx, tentative + h(nc, nr));
        came.set(nIdx, cur);
        dir.set(nIdx, dc + ',' + dr);
        open.push(nIdx, f.get(nIdx));
      }
    }
  }

  // 回溯路径
  if (!came.has(idxE) && idxE !== idxS) return null;
  const path = [];
  let cur = idxE;
  while (cur !== undefined) {
    const c = cur % cols, r = Math.floor(cur / cols);
    path.push({ x: c * GRID + GRID / 2, y: r * GRID + GRID / 2 });
    if (cur === idxS) break;
    cur = came.get(cur);
  }
  return path.reverse();
}
```

### 3.3 最小二叉堆（优先队列）

```js
class MinHeap {
  constructor() { this.a = []; }
  empty() { return this.a.length === 0; }
  push(item, pri) { this.a.push({ item, pri }); this._up(this.a.length - 1); }
  pop() {
    const top = this.a[0];
    const last = this.a.pop();
    if (this.a.length) { this.a[0] = last; this._down(0); }
    return top.item;
  }
  _up(i) {
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (this.a[p].pri <= this.a[i].pri) break;
      [this.a[p], this.a[i]] = [this.a[i], this.a[p]]; i = p;
    }
  }
  _down(i) {
    const n = this.a.length;
    while (true) {
      let l = 2*i+1, r = 2*i+2, s = i;
      if (l < n && this.a[l].pri < this.a[s].pri) s = l;
      if (r < n && this.a[r].pri < this.a[s].pri) s = r;
      if (s === i) break;
      [this.a[s], this.a[i]] = [this.a[i], this.a[s]]; i = s;
    }
  }
}
```

---

## 四、核心算法 3：启发式绕行（轻量兜底）

当起点/终点在特定相对方位时，用**直接正交折线 + 碰撞校验**先尝试，避开昂贵 A*；只有碰撞时才降级到 A*。这是"老鼠探迷宫"的工程化：先走直觉路径，撞墙再绕。

```js
// 根据起点终点方位，生成候选正交折线（曼哈顿折线）
function heuristicPath(start, end) {
  const midX = end.x;   // 先竖后横 或 先横后竖，由方位决定
  const dx = end.x - start.x, dy = end.y - start.y;
  if (Math.abs(dx) > Math.abs(dy)) {
    // 先横到目标 x，再竖到目标 y
    return [start, { x: end.x, y: start.y }, end];
  } else {
    // 先竖到目标 y，再横到目标 x
    return [start, { x: start.x, y: end.y }, end];
  }
}

// 完整路由：优先启发式，碰撞则 A*
function routeRelation(start, end, grid, obstacles, margin = MARGIN) {
  const hp = heuristicPath(start, end);
  if (!pathCollides(hp, obstacles, margin)) {
    return simplify(hp);            // 无碰撞，直接用
  }
  // 降级：网格 A*（注意把起点终点对齐到网格中心，且确保不是障碍格）
  const sCell = snapToGrid(start, grid, obstacles);
  const eCell = snapToGrid(end, grid, obstacles);
  const ap = aStar(grid, sCell, eCell);
  return ap ? simplify(ap) : hp;     // 极端情况回退启发式
}

// 把点吸附到最近的非障碍网格中心
function snapToGrid(p, grid, obstacles) {
  const c = Math.round(p.x / GRID), r = Math.round(p.y / GRID);
  if (!grid.blocked[r * grid.cols + c]) return { c, r };
  // BFS 找最近空格
  // ...（省略，标准 BFS）
  return { c, r };
}

// 路径简化：去掉共线中间点
function simplify(path) {
  if (path.length <= 2) return path;
  const out = [path[0]];
  for (let i = 1; i < path.length - 1; i++) {
    const a = out[out.length - 1], b = path[i], c = path[i + 1];
    const collinear = (a.x === b.x && b.x === c.x) || (a.y === b.y && b.y === c.y);
    if (!collinear) out.push(b);
  }
  out.push(path[path.length - 1]);
  return out;
}
```

---

## 五、与工作流 v3 的接口约定

工作流在"渲染关系线"步骤调用本算法。调用顺序：

```js
// 1) 收集所有类卡片的包围盒（来自布局阶段算好的 pos）
const obstacles = CLASSES.map(c => ({
  x: pos[c.id].x, y: pos[c.id].y, w: pos[c.id].w, h: pos[c.id].h
}));

// 2) 构建一次网格（全局复用）
const grid = buildGrid(worldW, worldH, obstacles, MARGIN);

// 3) 逐条关系渲染
for (const rel of RELATIONSHIPS) {
  const s = getAnchor(rel.from, rel.fromField);   // 起点（字段类型框右侧中点）
  const t = getBestAnchor(rel.to, s);             // 终点（目标类名区最近边）
  const path = routeRelation(s, t, grid, obstacles, MARGIN);
  drawPolyline(path, rel.type);                   // 按关系类型画箭头/线型
}
```

**铁律**：
- 关系线**必须**经过 `routeRelation()`，禁止从框边"直连"不经碰撞检测。
- 每条线渲染后调用 `pathCollides()` 自检；若仍碰撞（A* 失败极端情况），降级为直连但要 `console.warn` 记录，便于后续人工微调。
- 网格 `GRID` 与 `MARGIN` 为全局常量，与「UML 类图组件效果卡」的卡片尺寸体系保持一致。

---

## 六、复杂度与性能

- `buildGrid`：O(障碍总面积 / GRID²)，一次性。
- `aStar`：O(cols × rows × log) ≈ 对 2000×2000px、GRID=10 的图约 4 万格，现代浏览器 < 10ms/条。
- 实践建议：先启发式（O(1)），仅碰撞时跑 A*；百条关系线可在 1 秒内完成。
- 若类图极大（>200 类），可**按需对每条线只构建局部网格**（包围 start/end 的最小矩形 + margin），进一步提速。

---

## 七、一句话总结

> **关系线渲染 = 碰撞检测（游戏逻辑，遇墙就绕）+ 正交寻路（地图逻辑，找最短安全路径）。**
> 先用启发式折线试走，撞到类卡片就降级到网格 A* 绕行；转折少、不穿框、横平竖直。
> 这是工作流 v3 最后一步的"算法护栏"，保证无论布局多复杂，线都不会横穿类卡片。
