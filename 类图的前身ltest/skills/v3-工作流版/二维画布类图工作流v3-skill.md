---
name: 二维画布类图生成工作流 v3
description: 将"二维画布类图实现专家"升级为一整套**流水线工作流**：信息收集→搭建平台→渲染卡片→布局定位→关系线渲染。每一关有独立职责、需搜索的内容、须校验的产出。布局阶段用"关系驱动构图"（父上子下、兄弟并排、相关成簇、留白给线），关系线阶段用碰撞检测+寻路算法自动避让。
license: MIT
compatibility:
  - claude-code
  - cursor
  - windsurb
tools:
  - text
  - file_read
  - web_search
  - show_widget
  - browser_control
---

# 二维画布类图生成工作流 v3

## 〇、定位转变：从"专家单干"到"流水线作业"

v0.2 是**一个专家**：它一个人理解需求、查文档、定布局、画卡片、连关系线，所有职责混在一起，导致**整体布局失败**——只按预设"层"把类从左到右排成一行、层间纵向堆叠，完全没读 `relations`，父类可能和子类同层远距、关联线斜穿全图。

v3 是**一条流水线**，拆成 5 道关卡，每道关卡只干自己的事、只搜自己要的内容、只校验自己的产出：

```
关卡1 信息收集 ──► 关卡2 搭建平台 ──► 关卡3 渲染卡片 ──► 关卡4 布局定位 ──► 关卡5 关系线渲染
  (ClassList)      (交互画布)        (类型卡片)        (关系驱动构图)      (碰撞+寻路)
```

每一关的产出是下一关的输入。**任务分层执行，不一步到位**，避免大错误。

---

## 一、联合参考体系（5 件套，必须协同）

| 序号 | 文件 | 作用 | 引用时机 |
|------|------|------|---------|
| ① | `./类图制作规范手册-skill.md` | **理论约束**：7 类型配色、字体/行高、关系语义 | 画任何节点/关系前必读 |
| ② | `./类图关系线教学.html` | **代码语义对照**：6 种关系在代码中如何体现 | 判定关系类型时对照 |
| ③ | `./UML类图组件效果卡.html` | **视觉实现权威**：所有 CSS 的唯一来源 | 生成 CSS/HTML 时严格复刻 |
| ④ | `关系线碰撞与寻路算法-skill.md` | **算法子技能**：关系线避让与寻路 | 关卡5 渲染关系线时调用 |
| ⑤ | 本 skill | **流水线总控**：5 关卡流程与校验 | 全流程 |

**铁律 3 条（继承 v0.2 并加强）：**
1. **CSS 不创作**：颜色/字体/边框/行高一律从 ③ 复刻。
2. **连线不瞎画**：关联/聚合/组合起点 = 字段 type-ref 框右侧中点；继承/实现起点 = 类名区上边；终点 = 目标类名区最近边（用 `UMLLayoutConnector`）。
3. **矛盾服从新版**：① 与 ③ 冲突以 ③ 为准；布局冲突以**关卡4 的形状配方**为准。

---

## 二、关卡 0：前置准备（开跑前必做）

- [ ] 阅读 ① 规范手册，记住 7 种类型的视觉规则与关系语义。
- [ ] 打开 ③ 组件效果卡，定位其 `<style>` 与末尾 `UMLLayoutConnector` 工具类，准备复刻。
- [ ] 打开 ④ 算法子技能，记住 `buildGrid / aStar / routeRelation` 三个入口的调用方式。
- [ ] 确认目标项目/框架（如 Spring AI 2.0），准备官方文档 URL。

---

## 三、关卡 1：信息收集 → 构建 ClassList

**目标**：把零散信息变成**结构化对象集合** `ClassList`，每个类自带 `relations`（它知道自己的上级是谁、下级是谁、关联谁——"只知道自己的点"，不负责下下级）。

### 1.1 要搜索/收集的内容
- 目标项目的**官方文档 / 源码**，逐类确认：类名、中文名、类型（class/interface/abstract/enum/annotation/exception）、职责描述（中英）、属性（含可见性、类型；若类型是类/接口 → 标记 `isTypeRef` 与 `typeRefClass`）、方法。
- 类与类的**关系**，逐条判定类型（继承/实现/关联/聚合/组合/依赖），依据 ② 关系线教学从代码特征识别。

### 1.2 数据结构（字段宁冗余，不缺失）

```javascript
// ClassList = ClassNode[]（对象集合，可一直往里追加）
class ClassNode {
  constructor(cfg) {
    this.id = cfg.id;                         // 唯一 id（kebab-case）
    this.name = cfg.name;                    // 英文类名 PascalCase
    this.cnName = cfg.cnName;                // 中文类名
    this.type = cfg.type;                    // class|interface|abstract|enum|annotation|exception
    this.isCore = cfg.isCore || false;       // 是否架构主干核心类（后续高亮）
    this.desc = { en: cfg.desc?.en || '', zh: cfg.desc?.zh || '' };
    // ★ 属性：类型若为类/接口，isTypeRef=true 且 typeRef 指向目标类 id
    this.attrs = (cfg.attrs || []).map(a => ({
      vis: a.vis || '-', name: a.name, type: a.type,
      isTypeRef: a.isTypeRef || false,         // 字段类型是否为类/接口
      typeRef: a.typeRef || null,              // 被引用类的 id（用于关卡4/5连线）
      desc: a.desc || ''
    }));
    this.methods = (cfg.methods || []).map(m => ({
      vis: m.vis || '+', name: m.name, params: m.params || '',
      ret: m.ret || 'void', desc: m.desc || ''
    }));
    // ★ 关系：只记录"自己这个点"的上下游，不负责下下级
    this.relations = {
      parents:  (cfg.parents  || []),   // 继承/实现的父类/接口 id 列表（上级）
      children: (cfg.children || []),   // 被本类继承/实现的子类 id 列表（下级）
      assoc:    (cfg.assoc    || []),   // 关联/聚合/组合 的对端 { to, kind, field }
      deps:     (cfg.deps     || [])    // 依赖的对端 id 列表
    };
    // 布局阶段算出的坐标（关卡4 填充）
    this.pos = null;
  }
}

// 关系集合（也可从 ClassNode.relations 抽出集中维护）
// Relation = { from, to, type, fromField?, multiplicity?, roleName? }
```

> **为什么这样设计**：v0.2 的 `RelationshipManager` 把关系与类分离存。v3 把关系**内联进每个类对象**（`relations` 字段），符合用户"它只负责自己的点，读到这个点时知道上级/下级"的要求，且字段冗余不怕，不需要就留空。

### 1.3 本关校验清单
- [ ] 每个类的 `name/cnName/type` 齐全，`type` 属于 7 种之一。
- [ ] 凡属性类型是类/接口，`isTypeRef=true` 且 `typeRef` 指向**已存在于 ClassList 的 id**。
- [ ] 每条关系两端 id 都在 ClassList 中（孤儿关系 0 条）。
- [ ] 继承边构成**有向无环图**（无环，否则关卡4 分层会死循环）。

---

## 四、关卡 2：搭建交互平台

**目标**：在渲染任何内容前，先搭好一个**可交互的二维平面容器**，后续卡片/线都丢进去。

### 2.1 框架选型（三选一，按复杂度）
| 方案 | 适用 | 说明 |
|------|------|------|
| **原生 HTML/CSS + SVG overlay** | 标准类图、单文件交付 | 卡片=绝对定位 `div.uml-node`，线=`<svg>` 覆盖层；零依赖，推荐起步 |
| **Konva.js** | 高度定制、大量动画 | Canvas 引擎，完全控制 |
| **React + D3/SVG** | 企业级、组件化 | 数据驱动 |

> 无论选哪个，**渲染模式统一为**：类卡片用 HTML/CSS DOM（便于文字自适应撑开），关系线用 SVG overlay（`position:absolute; pointer-events:none`）。

### 2.2 平台必须实现的交互（来自用户明确要求）
- **搜索**：输入类名高亮命中节点、淡化其余。
- **一键折叠全部 / 一键展开全部**：折叠时卡片只留名称栏（高度收起至 ~10px 内容区），展开复原。
- **整体放大缩小**：滚轮缩放（`scale`），以光标为锚点。
- **平移拖拽**：空白处长按拖动画布（pan）。
- **节点拖拽**：拖动单个卡片改位置（拖完重算其关系线）。

### 2.3 本关校验清单
- [ ] 画布可平移、可缩放，缩放以光标为锚点不跳变。
- [ ] 搜索框输入可命中并高亮节点。
- [ ] 一键折叠/展开按钮生效，折叠后卡片高度正确收起。
- [ ] 节点可被拖动且拖后不丢失（位置写入 `ClassNode.pos`）。

---

## 五、关卡 3：渲染类卡片

**目标**：按 ClassList 数据把每类渲染成对应类型的卡片，**确保展示效果好——字不撑破边框、不溢出**。

### 3.1 渲染规则（严格复刻 ③ 组件效果卡）
- 类型 → CSS 类映射：`class→t-class`、`interface→t-interface`、`abstract→t-abstract`、`enum→t-enum`、`annotation→t-annot`、`exception→t-except`；`isCore` 叠加 `t-core`。
- 属性区：若 `attr.isTypeRef`，其类型名渲染为 `.type-ref` 框（颜色 = 被引用类型的边框色）。
- 名称栏底色、分隔线、字体大小/行高**全部从 ③ 复制**，不得自创。

### 3.2 防撑破 / 防溢出（用户重点关切）
- 卡片**宽高由内容动态撑开**（不写死宽高）；名称区、属性区、方法区用独立 `flex` 分区。
- 长文本用 `word-break: break-word; overflow-wrap: anywhere;` 防止横向溢出。
- 渲染后**实测每张卡片的 `offsetHeight`**，若超过预期上限（如 320px）则触发"方法区折叠/滚动"。
- `type-ref` 框内文字超长时 ellipsis + title 提示。

### 3.3 本关校验清单
- [ ] 7 种类型卡片各渲染正确，配色/字体与 ③ 逐像素一致。
- [ ] 随机抽 5 张卡片，内容填满时**边框无撑破、文字无溢出**（`offsetHeight` 合理）。
- [ ] `type-ref` 框颜色 = 被引用类型边框色。
- [ ] `isCore` 卡片有琥珀高亮且不覆盖类型边框色。

---

## 六、关卡 4：布局定位（★核心改进点，修复 v2 失败）

**目标**：根据 `relations` 决定每个类**该摆成什么形状、放什么位置**，让关系自己"长成结构"。这一步是 v2 缺失的。

### 4.1 布局算法（5 步，层层执行）

**Step A — 建图**：从 `ClassNode.relations` 抽出三类边：
- 继承边 `parents→children`（用于分层）
- 聚合/组合边（用于聚簇）
- 关联/依赖边（用于就近）

**Step B — 分层（Layering）**：longest-path 法。无父类的根（接口/抽象类）在层 0；子类层号 = `max(父类层号)+1`。→ **父类一定在子类上方**。

**Step C — 同层聚簇排序（v2 严重缺失）**：同一层内**不按 id 排序**，而按连接关系聚拢：
- 用连通分量把有关系（继承/关联/聚合）的类聚成一簇；
- 子类**水平居中于父类下方**（对齐父类中点）；
- 兄弟子类在父下方**均匀并排**；
- 角色补偿：Context/调用方偏左列，被调方/策略/状态偏右列，工厂独立成轴。

**Step D — 算坐标**：
```
y = layer * (CARD_H + BAND_GAP)
x = 父类中点x + 兄弟偏移（居中展开）
```

**Step E — 留白校验**：遍历所有类框，两两最小间距 ≥ `MIN_GAP`（默认 60px）。不足则整体放大画布或插入虚拟间距，**给关系线预留"走廊"**。

### 4.2 形状配方表（从 23 种设计模式提炼，详见 `../设计模式布局研究/设计模式类图布局规律.md`）

| 模式/关系形态 | 形状配方 |
|------|---------|
| 继承树 | 父上、子下并居中（倒 T / 树） |
| 组合/递归 | 父居中，子扇形展开，Composite 自指 Component |
| 装饰链 | Component 顶 → ConcreteComponent + Decorator 下 → ConcreteDecorator 再下（垂直堆叠） |
| 桥接 | 两条正交继承轴交叉（Abstraction 轴 × Implementor 轴） |
| 适配器 | 中间 Adapter 桥接两侧（Target 左、Adaptee 右） |
| 工厂方法/抽象工厂 | Creator 轴（左）× Product 轴（右），双网格 |
| 外观 | Facade 左 → 子系统簇右 |
| 中介者 | Mediator 上 → Colleague 并排下 |
| 观察者/策略/状态 | Subject/Strategy/State 接口（上/侧）→ 具体实现成簇（下） |
| 责任链 | Handler 顶 → ConcreteHandler 链（垂直或水平） |

> 关键原则：**位置由角色与关系决定，不是由数组顺序决定**。子居中于父、兄弟并排成列、相关类成簇、簇间留白。

### 4.3 本关校验清单
- [ ] 任意 `A extends B`：B 的 `y` < A 的 `y`（父在上）。
- [ ] 每个子类在其父类**水平中点附近**（|子中心x − 父中心x| < 1/2 父宽 + 容差）。
- [ ] 无两类框重叠（两两间距 ≥ `MIN_GAP`）。
- [ ] 关联/聚合对端类**在相邻区域**（簇内），不是被推到对角。
- [ ] 画布整体无"斜穿全图"的长距离对顶连线（若仍有，关卡5 的寻路会兜底，但布局应尽量就近）。

---

## 七、关卡 5：渲染关系线（碰撞 + 寻路）

**目标**：逐条读 `relations`，用**算法子技能**自动避让类卡片、走最优正交路径。

### 5.1 调用 ④ 算法子技能
```js
const obstacles = CLASSES.map(c => ({ x: c.pos.x, y: c.pos.y, w: c.pos.w, h: c.pos.h }));
const grid = buildGrid(worldW, worldH, obstacles, MARGIN);   // 一次构建，全局复用
for (const rel of getAllRelations(ClassList)) {
  const s = getStartAnchor(rel);        // 关联/聚合/组合→字段type-ref右侧中点；继承/实现→类名区上边
  const t = getBestAnchor(rel.to, s);   // 目标类名区最近边
  const path = routeRelation(s, t, grid, obstacles, MARGIN); // 先启发式，碰撞则 A* 绕行
  drawPolyline(path, rel.type);         // 按类型画箭头/线型/流光
}
```
- 起点/终点锚点计算沿用 `UMLLayoutConnector`（见 ③ 末尾脚本）。
- 线型/箭头/marker 定义**从 ③ 复刻**（关联实线箭头、依赖虚线、聚合空菱、组合实菱等）。
- 核心关系附加**流光动画**（从尾部流向头部，见 v0.2 §4.2，保持不变）。

### 5.2 本关校验清单
- [ ] 每条线都经过 `routeRelation()`，**无一条从框边直连不经碰撞检测**。
- [ ] 随机抽 10 条线，`pathCollides()` 自检为 false（不穿任何类框）。
- [ ] 关系线类型正确（继承空三角、实现虚线空三角、关联实线箭头……）。
- [ ] 点击某类时，其关联类的边框出现蓝色加深阴影（交互高亮，v0.2 已验证良好，保留）。
- [ ] 流光方向 = from → to（尾部流向箭头头部）。

---

## 八、交付物规格
- **基础版（单 HTML 文件，推荐）**：内联 CSS（从 ③ 复刻）+ JS。含 5 关逻辑：ClassList 构建 → 平台 → 卡片渲染 → 布局（§4）→ 关系线（§5）。功能：搜索、折叠/展开、缩放、平移、拖拽、关联高亮、流光。
- **增强版**：React + Konva，布局/线算法抽成独立模块便于单测。

## 九、质量控制（按关卡，可逐关验收）
| 关卡 | 关键质量门 |
|------|-----------|
| 1 信息 | 关系无孤儿、继承无环、typeRef 指向存在 |
| 2 平台 | 缩放锚点正确、折叠/展开/搜索均生效 |
| 3 卡片 | 7 类型视觉与 ③ 一致、文字不撑破不溢出 |
| 4 布局 | 父上子下、子居中父、无重叠、留白充足 |
| 5 线 | 全经算法避让、无穿框、类型/方向正确 |

## 十、与 v0.2 的差异（一句话）
> v0.2 是一个人闷头画，**布局只按层排格子** → 失败。
> v3 是五道关卡流水线：**关卡4 用关系驱动构图（父上子下、兄弟并排、相关成簇、留白给线），关卡5 用碰撞+寻路算法让线自动避让** → 整体结构可读。
> 卡片视觉、type-ref 连线起点、核心高亮、流光等已验证良好的部分**原样保留**。
