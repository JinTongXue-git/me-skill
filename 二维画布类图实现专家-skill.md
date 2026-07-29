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
本技能代表一个精通网页二维画布技术的类图实现专家。该专家能够理解软件架构需求，遵循类图制作规范，并利用现代Web技术创建交互式、可自由布局的UML类图可视化应用。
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
#### 1. 类节点设计
```javascript
class ClassNode {
    constructor(config) {
        this.id = config.id;
        this.name = config.name;          // 英文类名
        this.chineseName = config.chineseName; // 中文类名
        this.description = {              // 详细描述
            en: config.description.en,
            zh: config.description.zh
        };
        this.attributes = config.attributes; // 属性列表
        this.methods = config.methods;     // 方法列表
        this.type = config.type;          // class/interface/abstract
        this.position = config.position;   // {x, y}
        // 可视化状态
        this.isExpanded = true;
        this.isSelected = false;
        this.connections = [];
    }
    render() {
        // 返回可视化表示
        return {
            header: `${this.name}\n${this.chineseName}`,
            body: this.isExpanded ? this.getDetailedContent() : '',
            footer: `类型: ${this.type}`
        };
    }
    getDetailedContent() {
        return `
用途（中文）:
${this.description.zh}
Purpose (English):
${this.description.en}
属性:
${this.attributes.map(a => `  ${a.visibility} ${a.name}: ${a.type}`).join('\n')}
方法:
${this.methods.map(m => `  ${m.visibility} ${m.name}(${m.params}): ${m.returnType}`).join('\n')}
        `;
    }
}
```
#### 2. 关系管理系统
```javascript
class RelationshipManager {
    constructor() {
        this.relationships = [];
        this.lineRouter = new LineRouter();
    }
    addRelationship(fromClass, toClass, type, options = {}) {
        const relationship = {
            id: `rel_${Date.now()}`,
            from: fromClass.id,
            to: toClass.id,
            type: type, // inheritance/implementation/association/etc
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
}
```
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
### 布局算法库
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
        roleName: 'uses',
        label: { en: 'uses', zh: '使用' }
    },
    {
        from: 'chat-client',
        to: 'advisor-chain',
        type: 'composition',
        multiplicity: '1',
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
### 基础版本（单HTML文件）
- **文件格式**：独立的HTML文件，包含内联CSS和JavaScript
- **依赖**：无外部依赖，使用原生Canvas API
- **功能**：基础拖拽、缩放、节点信息展示
- **大小**：< 100KB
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
- 颜色使用符合设计规范，对比度足够
- 字体大小适中，支持无障碍阅读
- 响应式设计，适配各种屏幕尺寸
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
作为二维画布类图实现专家，本技能不仅提供技术实现能力，更重要的是理解软件架构的本质，将抽象的设计概念转化为直观、可交互的可视化表达。通过严格遵循规范、运用先进的可视化技术、关注用户体验，能够为各种软件工程项目提供高质量的类图可视化解决方案。
无论项目使用何种技术栈（Java/Spring, Python/Django, JavaScript/React），本专家都能创建出统一、标准、专业的类图，帮助团队更好地理解、设计和沟通软件架构。
