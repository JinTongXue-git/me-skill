---
name: 二维画布类图实现专家
description: 精通在网页二维画布上实现交互式UML类图的专家技能，能够根据规范手册和用户需求，创建精美、可交互、支持自由布局的类图可视化应用。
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
# 二维画布类图实现专家
## 概述
本技能代表一个精通网页二维画布技术的类图实现专家。该专家能够理解软件架构需求，遵循类图制作规范，并利用现代Web技术创建交互式、可自由布局的UML类图可视化应用。在面对包含数十乃至上百个类的大型类图时，专家还擅长通过**核心类高亮聚焦**与**关系线流光动画**两大手段，帮助阅读者在信息过载中快速锁定架构主干、追踪类间关系走向。

## ⚠️ 联合技能体系 — 必须协同引用的 4 件套

本 skill 不是独立工作的。在生成任何类图之前，你必须**同时参阅以下 4 份文件**，确保输出一致：

| 序号 | 文件 | 作用 | 引用时机 |
|------|------|------|---------|
| ① | `类图制作规范手册-skill.md` | **理论约束**：7 类型配色、字体/行高、关系语义、type-ref 颜色映射 | 开始画任何节点/关系之前必读 |
| ② | `类图关系线教学.html` | **代码语义对照**：6 种关系在 Java 代码中如何体现 | 画关系线时对照，确保语义正确 |
| ③ | `UML类图组件效果卡.html` | **视觉实现权威**：所有 CSS 约束的**唯一来源**，含 7 种类型样式、type-ref 渲染、关系线 marker 定义、连线起点规则 | 生成 HTML CSS 时**严格复制**，不得自创 |
| ④ | 本 skill 自身 | **工程实现**：数据模型、布局算法、交互控制、工具类使用 | 架构规划、代码组织 |

**铁律 3 条：**
1. **CSS 不创作**：所有颜色、字体、边框值从 ③ 的 CSS 中**复刻**，绝不临时想象。
2. **连线不瞎画**：关联/聚合/组合的起点 = 字段 type-ref 框右侧中点（用 `UMLLayoutConnector.getTypeRefRightMid()`），不是源类外框。
3. **矛盾服从新版**：如果 ① 和 ③ 对同一事项的规定不一致（如颜色），**以 ③（组件效果卡）为准**，因为它是最新验证过的版本。

## 核心能力画像
### 技术专长
1. **二维画布引擎专家**
   - 精通 Konva.js、Fabric.js、Paper.js 等Canvas库
   - 熟练掌握 Mermaid.js 的交互扩展和自定义布局
   - 能够实现节点的拖拽、缩放、连线自动避让
   - 支持画布的无限滚动和缩放
2. **交互设计能力**
   - 实现类节点的展开/折叠功能
   - 支持关系线的动态绘制和编辑
   - 提供属性/方法的筛选和搜索
   - 实现多选、分组、对齐等操作
3. **可视化优化**
   - 自动布局算法（力导向、分层、树状）
   - 智能关系线路由
   - 响应式设计适配不同屏幕
   - 高性能渲染大数据量类图
   - 核心类视觉聚焦：用醒目的高亮边框与发光效果标记架构主干类，让关键类在密集节点中一眼可辨
   - 关系线流光追踪：为关系线叠加从尾部流向头部的灯带式流光动画，用运动方向暗示关系走向，辅助阅读者快速理清类间脉络
### 工程理解能力
- 理解"跨技术栈统一参考"的设计理念
- 能够将抽象的架构概念转化为直观的可视化
- 识别不同技术实现（Spring/Django, Vue/React）背后的通用设计模式
- 在可视化中突出架构的核心层次和关键关系
## 工作流程
### 输入处理
```
用户需求 + 类图规范 + 架构信息 → 专家分析 → 可视化方案
```
### 执行步骤
1. **需求分析阶段**
   - 解析用户提供的架构描述（如Spring AI 2.0的6层架构）
   - 识别核心类、接口、关键关系
   - 确定需要强调的设计模式和架构原则
   - 标记架构主干上的核心类（主入口、关键抽象接口、标志性实现），后续用高亮样式凸显
2. **规范遵循阶段**
   - 严格应用《类图制作规范手册》的所有规则
   - 确保类表示法、关系语义的准确性
   - 实现中英文双语支持，提供丰富的描述性内容
3. **技术实现阶段**
   - 选择最适合的技术栈（基于需求复杂度）
   - 设计交互式画布的数据结构和渲染逻辑
   - 实现核心功能：拖拽、连线、布局、搜索等
4. **优化交付阶段**
   - 性能优化，确保流畅交互
   - 添加使用说明和交互提示
   - 生成独立部署的HTML应用
## 技术实现方案
### 基础架构选择
#### 方案A：Mermaid.js + 交互扩展（推荐用于标准类图）
```javascript
// 核心优势：语法简洁，自动布局，易于扩展
const diagram = `
classDiagram
    class ChatClient {
        +prompt() String
        +stream() Stream
    }
    ChatClient --> ChatModel : 使用
    ChatClient --> AdvisorChain : 包含
`;
```
#### 方案B：Konva.js 自定义引擎（推荐用于高度定制）
```javascript
// 核心优势：完全控制，丰富交互，高性能
const stage = new Konva.Stage({ container: 'container', width, height });
const layer = new Konva.Layer();
// 创建类节点
const classNode = new Konva.Group({
    x: 100,
    y: 100,
    draggable: true
});
// 添加关系线
const connection = new Konva.Arrow({
    points: [startX, startY, endX, endY],
    pointerLength: 10,
    pointerWidth: 10,
    stroke: 'black'
});
```
#### 方案C：React + D3.js + SVG（推荐用于企业级应用）
```javascript
// 核心优势：组件化，数据驱动，生态系统丰富
function ClassNode({ data, x, y }) {
    return (
        <g className="class-node" transform={`translate(${x}, ${y})`}>
            <rect width={width} height={height} />
            <text y={20}>{data.name}</text>
            {/* 详细内容 */}
        </g>
    );
}
```
### 核心功能实现
#### 1. 类节点设计（与组件效果卡视觉约束严格对齐）
```javascript
class ClassNode {
    constructor(config) {
        this.id = config.id;
        this.name = config.name;          // 英文类名（PascalCase）
        this.chineseName = config.chineseName; // 中文类名
        this.description = {              // 详细描述
            en: config.description.en,
            zh: config.description.zh
        };
        this.attributes = config.attributes; // 属性列表 [{visibility, name, type, isTypeRef, typeRefClass}]
        this.methods = config.methods;     // 方法列表 [{visibility, name, params, returnType}]
        this.type = config.type;          // class/interface/abstract/enum/annotation/exception
        this.position = config.position;   // {x, y}
        this.isCore = config.isCore || false;  // 是否架构主干核心类
        // ★ 视觉样式（从组件效果卡 CSS 映射，不自行定义）
        this.style = {
            borderColor: config.borderColor,     // 边框颜色，如 '#1e40af'
            borderWidth: config.borderWidth,     // 边框宽度，如 '2px'
            nameBg: config.nameBg,               // 名称栏底色，如 '#eff6ff'
            nameColor: config.nameColor,         // 类名字体颜色
            separatorColor: config.separatorColor // 分隔线颜色，如 '#93c5fd'
        };
        // 可视化状态
        this.isExpanded = true;
        this.isSelected = false;
        this.connections = [];
    }

    /**
     * 获取 CSS 类名（直接复用组件效果卡的 class 名）
     * 例如：type='class' → 't-class'；isCore=true → 叠加 't-core'
     */
    getCSSClass() {
        const typeMap = {
            'class': 't-class', 'interface': 't-interface',
            'abstract': 't-abstract', 'enum': 't-enum',
            'annotation': 't-annot', 'exception': 't-except'
        };
        const base = typeMap[this.type] || 't-class';
        return this.isCore ? `${base} t-core` : base;
    }
}
#### 2. 关系管理系统（字段级 type-ref 起点）
```javascript
class RelationshipManager {
    constructor() {
        this.relationships = [];
        this.lineRouter = new LineRouter();
    }

    /**
     * 添加关系。
     * CRITICAL: fromFieldEl 是源类中触发关系的 type-ref DOM 元素，
     * 连线起点必须从它的右侧中点出发，不是从源类外框。
     */
    addRelationship(fromClass, toClass, type, options = {}) {
        const relationship = {
            id: `rel_${Date.now()}`,
            from: fromClass.id,
            to: toClass.id,
            type: type, // inheritance/implementation/association/aggregation/composition/dependency
            // ★ 字段级连线：记录触发关系的字段和 type-ref 元素
            fromField: options.fromField || null,       // 如 { name: 'currentOrder', type: 'Order' }
            fromFieldEl: options.fromFieldEl || null,   // DOM 中的 .type-ref 元素引用
            multiplicity: options.multiplicity,
            roleName: options.roleName,
            label: {
                en: this.getRelationshipLabel(type, 'en'),
                zh: this.getRelationshipLabel(type, 'zh')
            }
        };
        this.relationships.push(relationship);
        this.updateVisualConnections();
    }

    getRelationshipLabel(type, language) {
        const labels = {
            inheritance: { en: 'inherits from', zh: '继承自' },
            implementation: { en: 'implements', zh: '实现' },
            association: { en: 'associated with', zh: '关联' },
            aggregation: { en: 'contains', zh: '包含（聚合）' },
            composition: { en: 'composed of', zh: '由...组成' },
            dependency: { en: 'depends on', zh: '依赖' }
        };
        return labels[type]?.[language] || type;
    }

    /**
     * 更新关系的视觉连线。
     * 根据关系类型选择不同的连线起点规则：
     * - 关联/聚合/组合：起点 = fromFieldEl 的右侧中点（用 UMLLayoutConnector.getTypeRefRightMid()）
     * - 继承/实现：起点 = 源类名区域上边框中点
     * - 依赖：起点 = 方法参数中 type-ref 的右侧中点
     * 终点统一 = 目标类的类名区域最优连接点（用 calculateBestConnection）
     */
    updateVisualConnections() {
        // 每次 DOM 变化后重新计算，而非硬编码坐标
        this.relationships.forEach(rel => this.drawRelationshipLine(rel));
    }

    drawRelationshipLine(rel) {
        const { type, fromFieldEl, from, to } = rel;
        const sourceNode = document.getElementById(from);
        const targetNode = document.getElementById(to);
        const container = sourceNode.closest('.rel-canvas');
        const svg = container.querySelector('svg.overlay');

        let startPoint, endPoint;

        // 起点规则分两类
        if (['association', 'aggregation', 'composition', 'dependency'].includes(type)) {
            // 字段级：从 type-ref 框右侧中点出发
            if (!fromFieldEl) {
                console.warn(`关系 ${rel.id}: 缺少 fromFieldEl，回退到类外框右侧中点`);
                startPoint = UMLLayoutConnector.getCardBorderPoints(sourceNode, container).right;
            } else {
                startPoint = UMLLayoutConnector.getTypeRefRightMid(fromFieldEl, container);
            }
        } else {
            // 继承/实现：从类名区域顶部出发
            startPoint = UMLLayoutConnector.getClassNameRegionPoints(sourceNode, container).top;
        }

        // 终点：用智能算法选择最近连接点
        const targetPts = UMLLayoutConnector.getClassNameRegionPoints(targetNode, container);
        const conn = UMLLayoutConnector.calculateBestConnection(
            { rightMid: startPoint, center: startPoint },
            targetPts
        );

        // 绘制（虚线/实线/箭头/菱形由 type 决定）
        const lineOpts = this.getLineOptions(type);
        UMLLayoutConnector.drawLine(svg, conn.start, conn.end, lineOpts);
    }

    getLineOptions(type) {
        const opts = {
            inheritance:   { stroke: '#374151', strokeWidth: '1.4', markerEnd: 'url(#m-tri-hollow)' },
            implementation:{ stroke: '#374151', strokeWidth: '1.4', markerEnd: 'url(#m-tri-hollow)', dash: '6,3' },
            association:   { stroke: '#374151', strokeWidth: '1.4', markerEnd: 'url(#m-arrow-solid)' },
            aggregation:   { stroke: '#374151', strokeWidth: '1.4', markerEnd: 'url(#m-arrow-solid)', markerStart: 'url(#m-dia-empty)' },
            composition:   { stroke: '#374151', strokeWidth: '1.4', markerEnd: 'url(#m-arrow-solid)', markerStart: 'url(#m-dia-solid)' },
            dependency:    { stroke: '#374151', strokeWidth: '1.4', markerEnd: 'url(#m-arrow-solid)', dash: '5,3' },
        };
        return opts[type] || opts.association;
    }
}
```

> **对比旧版**：旧版 RelationshipManager 只记录 from/to 类 ID，连线从类外框到类外框。新版引入 `fromFieldEl`（DOM 元素引用），连线起点精确到字段内的 type-ref 框。
#### 3. 画布交互控制器
```javascript
class CanvasController {
    constructor(canvasElement) {
        this.canvas = canvasElement;
        this.zoomLevel = 1;
        this.offset = { x: 0, y: 0 };
        this.selectedNodes = new Set();
        this.isDragging = false;
        this.setupEventListeners();
    }
    setupEventListeners() {
        // 鼠标拖拽画布
        this.canvas.addEventListener('mousedown', this.handleMouseDown.bind(this));
        this.canvas.addEventListener('mousemove', this.handleMouseMove.bind(this));
        this.canvas.addEventListener('mouseup', this.handleMouseUp.bind(this));
        // 滚轮缩放
        this.canvas.addEventListener('wheel', this.handleWheel.bind(this));
        // 键盘快捷键
        document.addEventListener('keydown', this.handleKeyDown.bind(this));
    }
    handleWheel(event) {
        event.preventDefault();
        const zoomFactor = event.deltaY > 0 ? 0.9 : 1.1;
        this.zoomLevel *= zoomFactor;
        this.applyTransform();
    }
    applyTransform() {
        this.canvas.style.transform = `
            translate(${this.offset.x}px, ${this.offset.y}px)
            scale(${this.zoomLevel})
        `;
    }
    // 更多交互方法...
}
```
#### 4. 核心类高亮与关系线流光（视觉聚焦与关系追踪）

当类图规模扩展到数十乃至上百个类时，阅读者会面临两大痛点：**"看不到主干"**——核心类淹没在密集节点中难以辨识；**"追不到关系"**——一条关系线从尾端追踪到箭头头部要花很久，容易跟丢。本节给出经过实战验证的两项增强，专门解决这两个问题。

##### 4.1 核心类高亮边框

**设计理念**：不是所有类都同等重要。架构主干上的关键类（主入口、核心抽象接口、标志性实现）应通过更强的视觉权重脱颖而出，让阅读者第一眼就能锁定主干。

**数据标记**：在类数据中用 `isCore` 字段或集中的 `CORE_IDS` 集合标记核心类，渲染时据此附加高亮样式，而非把"是否核心"硬编码进样式——这样核心清单可随架构理解深化而随时调整。

```javascript
// 集中维护核心类清单，便于调整
const CORE_IDS = new Set([
  'ChatClient', 'Prompt',               // 应用层入口
  'ChatModel', 'EmbeddingModel',        // 核心抽象
  'ToolCallingAdvisor', 'VectorStore'   // 标志性组件
]);
// 渲染节点时附加 core 标记
const cls = CORE_IDS.has(c.id) ? ' core' : '';
node.setAttribute('class', `cls-node${cls}`);
```

**样式实现**：直接复用组件效果卡中的 `.t-core` CSS 类（不要重写！）：

```css
/* 从 UML类图组件效果卡.html 第 128-133 行复制，不得修改 */
.t-core {
  box-shadow:
    0 0 0 3px rgba(245,158,11,.35),
    0 0 14px 3px rgba(245,158,11,.18);
}
.t-core .un-classname { color:#b45309 !important; }
```

**优先级约定**：组件效果卡的 `.t-core` 使用 `!important` 确保核心高亮不被类型默认色覆盖。临时交互状态（如搜索命中）应定义在 `.t-core` 之后。整体约定为：`.t-type` < `.t-core` < `.t-selected`。

##### 4.2 关系线流光动画

**设计理念**：关系线的箭头在头部、尾端在远处，静态线条难以快速判断"从哪到哪"。在主线上叠加一层**从尾部流向头部**的灯带式流光，用运动方向暗示关系走向，帮助阅读者顺光追踪。

**实现方式**：每条关系线渲染两层——底层是静态主线（承载箭头与线型语义），上层是一条带 `stroke-dasharray` 的流光线，用 CSS `@keyframes` 让 `stroke-dashoffset` 持续变化，使虚线段沿路径正方向（from → to）移动。

```javascript
// 主线（静态，承载箭头与线型语义）
el('line', { x1: sx, y1: sy, x2: ex, y2: ey,
  class: `rel-line${strong}`, 'marker-end': markerEnd }, g);
// 流光叠加层（从尾部流向头部，不挡交互）
el('line', { x1: sx, y1: sy, x2: ex, y2: ey,
  class: `rel-flow${strong}` }, g);
```

```css
.rel-flow {
  fill: none; stroke: #60a5fa; stroke-width: 2;
  stroke-dasharray: 8 16; stroke-linecap: round;
  opacity: 0.85; pointer-events: none;
  animation: flowDash 1.8s linear infinite;
}
.rel-flow.strong { stroke: #6366f1; }      /* 关键关系用更醒目的靛蓝 */
@keyframes flowDash {
  from { stroke-dashoffset: 24; }
  to   { stroke-dashoffset: 0; }            /* offset 减小 → 光从 from 流向 to */
}
```

**方向正确性**：`stroke-dashoffset` 从正数减小到 0 时，dash 模式沿路径正方向（起点 → 终点，即 from → to）移动，正好让光从尾部流向箭头头部，与关系语义一致。

**性能与体验**：流光线设 `pointer-events: none`，不干扰悬浮提示与点击命中；CSS 动画由浏览器合成层处理，几十条线同时流动仍可保持流畅。若类图极大、关系极多，可将流光限于"核心关系"或仅在悬浮某节点时点亮其关联线，避免全局动画过载。

### 布局算法库

#### 0. 必用工具类：UMLLayoutConnector（替代所有硬编码坐标）

**所有关系线的起点/终点计算必须通过此工具类，绝不硬编码像素坐标。** 该工具类的完整实现参见 `UML类图组件效果卡.html` 末尾的 `<script>` 标签。

**核心 API：**

```javascript
class UMLLayoutConnector {
  // ── 坐标获取 ──
  static getRect(el, container) → {x, y, w, h, right, bottom, cx, cy}
  // 原理：getBoundingClientRect() 视口坐标 - 容器视口坐标 = 相对坐标

  static getTypeRefRightMid(typeRefEl, container) → {x, y}
  // ★ 关联/聚合/组合的连线起点：字段 type-ref 框的右侧中点
  // 计算：{ x: rect.right, y: rect.cy }
  //     即右上角和右下角的中间点

  static getTypeRefPoints(typeRefEl, container) → {tl, tr, bl, br, rightMid, center}
  // type-ref 框的 4 角 + 右侧中点 + 中心点

  static getClassNameRegionPoints(nodeEl, container) → {top, bottom, left, right, tl, tr, bl, br, center}
  // 类名区域(.un-name)的 8 个边框连接点 + 中心点
  // ★ 箭头端通常指向此区域的某一边

  static getCardBorderPoints(nodeEl, container) → {top, bottom, left, right, tl, tr, bl, br, center}
  // 整个卡片(.uml-node)的外边框连接点
  // 用于从下方连入的场景

  static getCardBottomMid(nodeEl, container) → {x, y}
  // 卡片底部中间点（继承/实现时，父类/接口从此点连接）

  // ── 智能连接点选择（核心算法）──
  static calculateBestConnection(sourcePoints, targetPoints, options?) → {start, end}
  // 决策矩阵：
  // |dx| > |dy|*1.5 → 水平主导：dx>0?源右→目标左 : 源左→目标右
  // |dy| > |dx|*1.5 → 垂直主导：dy>0?源下→目标上 : 源上→目标下
  // 对角线 → 选择最近角点
  // options: { sourceAnchor, targetAnchor } 可强制指定锚点

  // ── SVG 绘制 ──
  static drawLine(svg, p1, p2, options?) → SVGLineElement
  // options: { stroke, strokeWidth, markerEnd, markerStart, dash }

  static drawLabel(svg, text, x, y, options?) → SVGTextElement
  // options: { anchor, fontSize, fill, bg } (bg='#fff' 加白色底框防遮挡)
}
```

**使用铁律：**
1. 关联/聚合/组合的起点：`UMLLayoutConnector.getTypeRefRightMid(fromFieldEl, container)`
2. 继承/实现的起点：`UMLLayoutConnector.getClassNameRegionPoints(sourceNode, container).top`
3. 终点：`UMLLayoutConnector.getClassNameRegionPoints(targetNode, container).left` 或通过 `calculateBestConnection` 自动选择
4. 页面加载后，用 `setTimeout(..., 100)` 延迟 100ms 重新计算一次（确保字体渲染完成）

#### 1. 自动分层布局（用于架构图）
```javascript
class HierarchicalLayout {
    constructor(nodes, relationships) {
        this.nodes = nodes;
        this.relationships = relationships;
        this.levels = {};
    }
    autoLayout() {
        // 1. 识别架构层次（应用层、服务层、核心层等）
        this.identifyArchitectureLayers();
        // 2. 每层内部分组
        this.groupWithinLayers();
        // 3. 计算位置
        this.calculatePositions();
        return this.nodes.map(node => ({
            id: node.id,
            x: node.x,
            y: node.y,
            width: node.width,
            height: node.height
        }));
    }
    identifyArchitectureLayers() {
        // 基于Spring AI的6层架构
        const layers = [
            'Application Layer',
            'Service Layer',
            'Advisor Chain Layer',
            'Core Abstraction Layer',
            'Model Integration Layer',
            'MCP Integration Layer'
        ];
        // 将节点分配到对应层次
        this.nodes.forEach(node => {
            const layer = this.determineNodeLayer(node);
            if (!this.levels[layer]) this.levels[layer] = [];
            this.levels[layer].push(node);
        });
    }
}
```
#### 2. 力导向布局（用于关系密集图）
```javascript
class ForceDirectedLayout {
    constructor(nodes, relationships) {
        this.nodes = nodes;
        this.relationships = relationships;
        this.forceSimulation = null;
    }
    startSimulation() {
        this.forceSimulation = d3.forceSimulation(this.nodes)
            .force('charge', d3.forceManyBody().strength(-300))
            .force('link', d3.forceLink(this.relationships).distance(100))
            .force('center', d3.forceCenter(this.width / 2, this.height / 2))
            .force('collision', d3.forceCollide().radius(50))
            .on('tick', this.ticked.bind(this));
    }
    ticked() {
        // 更新节点位置
        this.nodes.forEach(node => {
            node.element.setAttribute('transform', `translate(${node.x}, ${node.y})`);
        });
        // 更新关系线
        this.updateRelationshipLines();
    }
}
```
## Spring AI 2.0 类图实现示例
### 数据模型准备
```javascript
const springAIClasses = [
    {
        id: 'chat-client',
        name: 'ChatClient',
        chineseName: '聊天客户端',
        type: 'class',
        isCore: true,                      // 架构主干核心类，渲染时高亮
        description: {
            en: 'Main entry point for chat interactions, provides fluent API for building prompts and invoking models.',
            zh: '聊天交互的主要入口点，提供流畅的API用于构建提示词和调用模型。'
        },
        layer: 'Application Layer',
        attributes: [
            { visibility: '-', name: 'chatModel', type: 'ChatModel', description: '底层聊天模型实例' }
        ],
        methods: [
            { visibility: '+', name: 'prompt', params: 'PromptSpec', returnType: 'String', description: '执行同步聊天请求' },
            { visibility: '+', name: 'stream', params: 'PromptSpec', returnType: 'Stream<ChatResponse>', description: '执行流式聊天请求' }
        ]
    },
    // 更多类定义...
];
const springAIRelationships = [
    {
        from: 'chat-client',
        to: 'chat-model',
        type: 'association',
        multiplicity: '1',
        fromField: { name: 'chatModel', type: 'ChatModel', typeRefClass: 'tr-interface' },
        // ★ fromField 字段记录了触发此关系的属性名称和类型。
        //    渲染时，ChatClient 卡片中 chatModel 字段旁的 "ChatModel" type-ref 框
        //    会通过 UMLLayoutConnector.getTypeRefRightMid() 计算连线起点。
        roleName: 'uses',
        label: { en: 'uses', zh: '使用' }
    },
    {
        from: 'chat-client',
        to: 'advisor-chain',
        type: 'composition',
        multiplicity: '1',
        fromField: { name: 'advisorChain', type: 'AdvisorChain', typeRefClass: 'tr-interface' },
        label: { en: 'contains', zh: '包含' }
    }
    // 更多关系定义...
];
```
### 画布初始化
```javascript
function initializeSpringAICanvas() {
    // 1. 创建画布容器
    const container = document.createElement('div');
    container.id = 'spring-ai-diagram';
    container.style.cssText = `
        width: 100%;
        height: 100vh;
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        overflow: hidden;
    `;
    // 2. 创建画布
    const canvas = document.createElement('canvas');
    canvas.width = window.innerWidth * 2; // Retina支持
    canvas.height = window.innerHeight * 2;
    // 3. 初始化引擎
    const stage = new Konva.Stage({
        container: container,
        width: window.innerWidth,
        height: window.innerHeight
    });
    // 4. 创建节点和关系
    const nodes = createClassNodes(springAIClasses);
    const relationships = createRelationships(springAIRelationships);
    // 5. 应用分层布局
    const layout = new HierarchicalLayout(nodes, relationships);
    layout.autoLayout();
    // 6. 渲染到画布
    renderToCanvas(stage, nodes, relationships);
    return container;
}
```
## 交付物规格
### 基础版本（单HTML文件）— 推荐方式
- **文件格式**：独立的HTML文件，包含内联CSS和JavaScript
- **核心依赖**：UMLLayoutConnector 工具类（从组件效果卡复刻）
- **渲染模式**：类卡片 = HTML/CSS DOM（`.uml-node` 样式），关系线 = SVG overlay（`position:absolute; pointer-events:none`）
- **CSS 来源**：**必须**从 `UML类图组件效果卡.html` 的 `<style>` 中完整复制，不得自创样式值
- **功能**：拖拽、缩放、节点信息展示、核心类高亮、关系线流光
- **大小**：< 150KB
### 增强版本（现代Web应用）
- **技术栈**：React + TypeScript + Konva.js
- **功能**：完整交互、布局算法、导入导出、多人协作
- **部署**：可独立部署的SPA应用
- **大小**：< 1MB（压缩后）
### 企业版本（完整平台）
- **架构**：前端 + 后端API + 数据库
- **功能**：版本控制、权限管理、团队协作、模板库
- **集成**：与IDE、文档系统、CI/CD集成
- **部署**：Docker容器，云原生架构
## 使用场景示例
### 场景1：架构评审会议
```
用户需求： "我们需要在架构评审会上展示Spring AI 2.0的6层架构"
专家行动：
1. 创建分层清晰的布局，每层用不同颜色区分
2. 突出显示层与层之间的关键接口
3. 添加动画效果，逐步展示架构演进
4. 提供演讲者模式，支持逐步高亮
```
### 场景2：开发文档编写
```
用户需求： "为我们的微服务编写API文档，需要展示服务间关系"
专家行动：
1. 创建服务节点，包含完整的API端点信息
2. 使用不同线型表示HTTP方法（GET/POST/PUT/DELETE）
3. 添加数据流方向指示
4. 生成可嵌入文档的SVG图片
```
### 场景3：代码生成指导
```
用户需求： "根据类图自动生成项目骨架代码"
专家行动：
1. 解析类图中的所有类、属性、方法、关系
2. 根据技术栈（Spring Boot, Django等）生成对应代码
3. 保持类图与代码的同步更新能力
4. 提供代码模板自定义功能
```
## 质量控制标准
### 可视化质量
- 类节点布局整齐，关系线清晰不交叉
- 颜色使用与组件效果卡严格一致（7 种类型的 CSS 值不偏离）
- 字体大小、行高不偏离规范手册（类名 15px/1.35、属性 12.5px/1.75）
- type-ref 框颜色与被引用类型边框色联动
- 响应式设计，适配各种屏幕尺寸
- 核心类用 `.t-core` 高亮，不自定义发光色
- 关联/聚合/组合的连线起点在字段 type-ref 框，非源类外框
- 关系线流光方向正确（从尾部流向头部），速度适中
### 交互质量
- 拖拽流畅，无卡顿现象
- 缩放平滑，保持视觉焦点
- 点击响应及时，反馈明确
- 键盘快捷键完整，符合用户习惯
### 功能完整性
- 支持类图规范的所有元素
- 中英文双语内容准确完整
- 布局算法稳定，不产生重叠
- 导入导出功能可靠
### 性能指标
- 100个节点内渲染时间 < 100ms
- 内存占用稳定，无泄漏
- 滚动缩放时帧率 > 60fps
- 文件加载时间 < 3秒
## 扩展能力
### 插件系统架构
```javascript
class PluginSystem {
    constructor() {
        this.plugins = new Map();
    }
    registerPlugin(name, plugin) {
        this.plugins.set(name, plugin);
    }
    // 支持插件类型：
    // 1. 布局插件（自定义布局算法）
    // 2. 导出插件（PDF, PNG, SVG等）
    // 3. 分析插件（复杂度分析、设计模式识别）
    // 4. 集成插件（Git, JIRA, Confluence等）
}
```
### API接口设计
```javascript
// 对外提供的API接口
const diagramAPI = {
    // 数据操作
    addClass: (classData) => { /* ... */ },
    updateClass: (id, updates) => { /* ... */ },
    removeClass: (id) => { /* ... */ },
    // 布局操作
    autoLayout: (algorithm) => { /* ... */ },
    manualLayout: (positions) => { /* ... */ },
    // 导出功能
    exportAsSVG: () => { /* ... */ },
    exportAsPNG: () => { /* ... */ },
    exportAsJSON: () => { /* ... */ },
    // 协作功能
    share: (options) => { /* ... */ },
    collaborate: (sessionId) => { /* ... */ }
};
```
## 维护与演进
### 版本管理
- **v1.0**：基础交互式类图
- **v2.0**：添加布局算法和导出功能
- **v3.0**：支持团队协作和版本控制
- **v4.0**：AI辅助设计和代码生成
### 技术债管理
- 定期重构核心渲染引擎
- 保持依赖库更新到最新稳定版
- 编写完整的单元测试和集成测试
- 建立性能监控和告警机制
## 总结
作为二维画布类图实现专家，本技能不仅提供技术实现能力，更重要的是理解软件架构的本质，将抽象的设计概念转化为直观、可交互的可视化表达。

**本 skill 的三条生命线：**
1. **规范手册**提供"类图该怎么画"的理论答案 —— 所有语义问题都从这里查。
2. **关系线教学**提供"代码里怎么对应"的识别方法 —— 确保关系类型的判断不出错。
3. **组件效果卡**提供"画出来应该长什么样"的CSS权威答案 —— 所有颜色、字体、行高、type-ref 样式、连线规则都从这里复刻，绝不临时自创。

无论项目使用何种技术栈，本专家都能创建出统一、标准、专业的类图，帮助团队更好地理解、设计和沟通软件架构。
