---
name: UML类图组件渲染规范
description: |
  精确定义 UML 类图节点的视觉渲染规范：数据结构、CSS 约束（字体/色值/间距/自动撑高/折叠展开）、字段内类型引用着色、6 种关系线从属性字段级别引出的 SVG 实现。供 AI 生成类图 HTML/SVG 时参考执行，确保"不确定性→确定性"。
version: "1.0"
tags: [uml, class-diagram, component, rendering-spec, visual]
---

# UML 类图组件渲染规范

> **用途**：本规范是「二维画布类图实现专家」的子规范——专门定义**单个类节点**和**单条关系线**的精确视觉规则。
>
> **目标读者**：任何需要渲染 UML 类图的 AI 或开发者。遵循本规范即可产出像素级一致的类图组件。
>
> **依据来源**：基于用户手工制作的效果截图（3 张）+ 交互式验证后的 `UML类图组件效果卡.html`。

---

## 一、整体架构：模板 vs 数据驱动

### 1.1 核心原则

```
┌─────────────────────────────────────────────┐
│           数据（JSON 对象数组）                │
│   CLASSES = [ { id, name, type, ... }, ... ] │
│   RELATIONSHIPS = [ { from, to, type,... } ] │
└──────────────┬──────────────────────────────┘
               │ 渲染函数读取数据
               ▼
┌─────────────────────────────────────────────┐
│          模板（HTML/CSS/SVG 固定结构）         │
│  · 类节点 DOM 结构（4 区域 + 分隔线）           │
│  · 类型配色 CSS 变量                          │
│  · SVG marker <defs>（4 种端点形状）           │
│  · 折叠/展开逻辑                              │
│  · 字段类型引用着色规则                        │
└──────────────┬──────────────────────────────┘
               │ 输出
               ▼
┌─────────────────────────────────────────────┐
│        最终渲染产物（可见的 SVG/DOM 节点）      │
│  · 每个类节点外观完全确定                      │
│  · 每条关系线端点正确                         │
│  · 高度由内容撑开，不溢出                      │
└─────────────────────────────────────────────┘
```

**哪些是固定模板（写死在代码里）：**
- 类节点的 DOM 结构（名称栏 / 属性区 / 方法区 / 描述区）
- 每种类型的边框色 + 填充色 + 文字色的 CSS 值
- SVG `<marker>` 的 4 种端点形状定义（三角×2 + 菱形×2 + 箭头×1）
- stereotype 文字大小（10px）和颜色（#999999）
- 类名文字大小（15px 加粗）和中文描述（15px 常规）
- 属性/方法区最小高度（10px，空内容时保底）
- 分隔线样式（1px solid #d1d5db）

**哪些是数据驱动（从 JSON 读取后填充）：**
- 类名文本、中文描述文本
- 具体有哪些属性行、每行的 `visibility + name : type`
- 具体有哪些方法行、每行的 `visibility + name(params): returnType`
- 该类的类型（class/interface/abstract/enum/annotation/exception）
- 是否是核心类（叠加琥珀发光框）
- 节点的 x/y/width 位置（画布布局引擎决定）

---

## 二、类节点数据模型

```javascript
// ═══ 单个类节点的完整数据结构 ═══
{
  id: "customer",              // 唯一标识（用于关系线引用）
  name: "Customer",            // 英文类名（必填）
  cnName: "客户",              // 中文名称/用途说明（必填）
  // ── 类型维度（决定配色） ──
  type: "class",               // 枚举值:
                               //   "class" | "interface" | "abstract"
                               //   | "enum" | "annotation" | "exception"
  isCore: false,               // 是否核心类 → 叠加琥珀发光外框

  // ── 名称栏（stereotype 可选） ──
  stereotype: null,             // 如 "«interface»"、"«enum」"、"@Annotation"
                               // null 则不显示 stereotype 行

  // ── 属性区（可空数组 = 无属性） ──
  attributes: [
    {
      visibility: "-",         // "+" public / "-" private / "#" protected / "~" package
      name: "currentOrder",
      typeName: "Order",       // 类型名（原始字符串）
      typeKind: "class",       // 该类型的种类（用于着色）：
                               //   "class"|"interface"|"abstract"|"enum"
                               //   |"annotation"|"exception"|"primitive"
                               // "primitive" = String/int/boolean 等，不着色
    },
    {
      visibility: "-",
      name: "members",
      typeName: "List<Employee>", // 泛型也保留原样
      typeKind: "class",       // 泛型内的主类型决定着色色
      isGeneric: true,
    },
    { visibility: "-", name: "text", typeName: "String", typeKind: "primitive" }
  ],

  // ── 方法区（可空数组 = 无方法） ──
  methods: [
    {
      visibility: "+",
      name: "placeOrder",
      params: "",              // 参数列表字符串，如 "(Order o)"
      returnType: "void",
      isAbstract: false,       // true = 斜体显示（抽象方法）
    },
    {
      visibility: "+",
      name: "getName",
      params: "",
      returnType: "String",
      isAbstract: false,
    }
  ],

  // ── 底部描述区 ──
  description: "聚合根实体",    // 可选；null 则该区域仍留空(10px min)

  // ── 布局位置（由布局算法计算，非手动指定） ──
  x: 100, y: 200,
  width: 180,                  // 最小宽度建议 ≥160；实际宽度可略大于此值
  // height 不指定！由内容自动计算
}
```

---

## 三、类节点 DOM 结构与 CSS 规范

### 3.1 完整 DOM 树

```html
<!-- ═══ 类节点根容器 ═══ -->
<div class="uml-node t-{type} {isCore ? 't-core' : ''}"
     data-id="{id}"
     style="transform: translate({x}px,{y}px); width:{width}px;">

  <!-- ═══ 区域 1：名称栏 ═══ -->
  <div class="un-name">
    <!-- stereotype（仅 interface/enum/annotation 有） -->
    {stereotype ? '<div class="un-stereotype">{stereotype}</div>' : ''}

    <!-- 英文类名 -->
    <div class="un-classname">{name}{isCore?' ★':''}</div>

    <!-- 中文描述 -->
    <div class="un-desc">{cnName}</div>
  </div>

  <!-- 分隔线：名称栏 ↔ 属性区 -->
  <div class="un-separator"></div>

  <!-- ═══ 区域 2：属性区 ═══ -->
  <div class="un-section">
    {attributes.length > 0
      ? '<div class="un-content">'
        + attributes.map(a =>
            '<div class="un-attr-line">'
            + a.visibility + ' ' + a.name + ': '
            + (a.typeKind !== 'primitive'
                ? '<span class="type-ref tr-' + a.typeKind + '">' + renderTypeName(a) + '</span>'
                : a.typeName)
            + '</div>'
          ).join('')
        + '</div>'
      : '<div class="un-section-empty"></div>'  /* 空时保留 10px */
    }
  </div>

  <!-- 分隔线：属性区 ↔ 方法区 -->
  <div class="un-separator"></div>

  <!-- ═══ 区域 3：方法区 ═══ -->
  <div class="un-section">
    {methods.length > 0
      ? '<div class="un-content">'
        + methods.map(m =>
            '<div class="un-method-line"'
            + (m.isAbstract ? ' style="font-style:italic;color:#6b7280;"' : '')
            + '>' + m.visibility + ' ' + m.name + '(' + m.params + ')'
            + (m.returnType ? ': ' + m.returnType : '')
            + '</div>'
          ).join('')
        + '</div>'
      : '<div class="un-section-empty"></div>'
    }
  </div>

  <!-- 分隔线：方法区 ↔ 描述区 -->
  <div class="un-separator"></div>

  <!-- ═══ 区域 4：描述区 ═══ -->
  <div class="un-section">
    {description
      ? '<div class="un-desc-text">{description}</div>'
      : '<div class="un-section-empty"></div>'
    }
  </div>
</div>
```

### 3.2 关键 CSS 约束（精确值）

```css
/* ══════════════════════════════════════
   类节点根容器
   ══════════════════════════════════════ */
.uml-node {
  display: inline-flex;          /* ← 关键：高度随内容撑开 */
  flex-direction: column;
  border-radius: 5px;            /* 小圆角，不是大圆角 */
  overflow: hidden;              /* 防止圆角处漏出内部元素 */
  background: #ffffff;
  min-width: 170px;              /* 最小宽度 */
  /* 注意：不设 height！高度完全由内容撑开 */
}

/* ══════════════════════════════════════
   区域 1：名称栏
   ══════════════════════════════════════ */
.un-name {
  padding: 7px 10px 5px;        /* 内边距紧凑但不挤 */
  text-align: center;            /* 三行全部居中 */
  border-bottom: inherit;        /* 继承父级的 border-color */
}
.un-stereotype {
  font-size: 10px !important;    /* ← 固定 10px，不可变 */
  color: #999999 !important;     /* ← 固定 #999999，不可变 */
  letter-spacing: .5px;          /* 字母间距微调 */
  line-height: 1.3;
}
.un-classname {
  font-size: 15px !important;    /* ← 固定 15px，不可变 */
  font-weight: 700 !important;    /* ← 加粗，不可变 */
  color: #000000;                /* 黑色（默认）；核心类会被覆盖为 #b45309 */
  line-height: 1.35;             /* 紧凑行高 */
  margin-top: 1px;               /* 与 stereotype 的微小间距 */
}
.un-desc {
  font-size: 15px !important;    /* ← 固定 15px，不可变 */
  font-weight: 400;              /* 正常字重，不加粗 */
  color: #374151;                /* 中灰色 */
  line-height: 1.35;
  margin-top: 1px;
}

/* ══════════════════════════════════════
   分隔线
   ══════════════════════════════════════ */
.un-separator {
  height: 0;
  border-top: 1px solid #d1d5db; /* 浅灰分隔线 */
  margin: 0;
}

/* ══════════════════════════════════════
   内容区（属性 / 方法 共用）
   ══════════════════════════════════════ */
.un-content {
  padding: 5px 9px;              /* 左右留白让长类型名有空间 */
  font-size: 12.5px;             /* 等宽字体，稍小于名称栏 */
  font-family: "SF Mono","Cascadia Code","Consolas",monospace;
  line-height: 1.75;             /* 行高宽松，多行时不拥挤 */
  color: #374151;
}
.un-attr-line, .un-method-line {
  white-space: nowrap;           /* 单行不折行 */
}

/* ══════════════════════════════════════
   空区域（无属性/方法/描述时的保底）
   ══════════════════════════════════════ */
.un-section-empty {
  min-height: 10px !important;   /* ← 关键：空时至少 10px，让分隔线可见 */
  padding: 0;
}

/* ══════════════════════════════════════
   描述区文字
   ══════════════════════════════════════ */
.un-desc-text {
  padding: 5px 10px;
  font-size: 13px;
  color: #6b7280;               /* 比正文更浅的灰色 */
  line-height: 1.5;
}
```

---

## 四、类型配色系统（7 种类型 + 核心叠加）

### 4.1 配色表（CSS 变量 + 直接值对照）

| 类型 | CSS 类名 | 边框色 | 填充底色 | 类名文字色 | 名称栏底线 |
|------|----------|--------|----------|-----------|-----------|
| **Class 类** | `.t-class` | `#1e40af` | `#eff6ff` | `#1e40af` | `#93c5fd` |
| **Interface 接口** | `.t-interface` | `#16a34a` | `#f0fdf4` | `#16a34a` | `#86efac` |
| **Abstract 抽象类** | `.t-abstract` | `#60a5fa` | `#eff6ff` | `#2563eb` | `#93c5fd` |
| **Enum 枚举** | `.t-enum` | `#7c3aed` | `#f5f3ff` | `#7c3aed` | `#c4b5fd` |
| **Annotation 注解** | `.t-annot` | `#f59e0b` | `#fffbeb` | `#d97706` | `#fde68a` |
| **Exception 异常** | `.t-except` | `dc2626` | `#fef2f2` | `#dc2626` | `#fecaca` |

**特殊处理：**
- **抽象类**：`.t-abstract .un-classname` 额外加 `font-style: italic`
- **接口 / 枚举 / 注解**：名称栏额外显示 stereotype 行（10px / #999999）
- **异常**：无 stereotype，直接显示类名

### 4.2 核心类叠加层

```css
/* 叠加在任何 .t-* 之上，不替换类型色 */
.t-core {
  box-shadow:
    0 0 0 3px rgba(245, 158, 11, 0.35),   /* 第一层：琥珀粗外框 */
    0 0 14px 3px rgba(245, 158, 11, 0.18); /* 第二层：扩散发光 */
}
.t-core .un-classname {
  color: #b45309 !important;  /* 琥珀色覆盖原有类型色 */
}
```

**语义**：核心类同时表达两个信息——"它是什么类型"看边框/底色；"它是否核心"看琥珀外框。

---

## 五、字段内类型引用着色（关键创新）

### 5.1 设计动机

传统做法：关联线从**持有该字段的类的外边框**出发。
本规范的做法：关联线从**属性字段内部的类型框**出发。

**为什么？**
- 大图中一眼看出「哪个具体字段关联了哪个类」
- 同一个类有多个关联字段时，每条线的起点不同，不会混淆

### 5.2 着色规则

当属性的 `typeName` 引用的是另一个自定义类型时：

```css
/* 字段内类型引用框 —— 统一样式 */
.type-ref {
  display: inline-block;
  padding: 0 4px;               /* 内边距极小 */
  border-radius: 3px;           /* 微小圆角 */
  font-size: 11.5px;            /* 比属性区字体略小 */
  font-weight: 600;             /* 半加粗 */
  white-space: nowrap;          /* 不换行 */
  vertical-align: baseline;
  cursor: default;
  border: 1.2px solid transparent; /* 默认透明，按类型覆盖 */
  line-height: 1.6;
}

/* 按 typeKind 选择边框色 + 文字色 + 背景 */
.tr-class    { border-color: #1e40af; color: #1e40af; background: #eff6ff; }
.tr-interface{ border-color: #16a34a; color: #16a34a; background: #f0fdf4; }
.tr-abstract { border-color: #60a5fa; color: #2563eb; background: #eff6ff; }
.tr-enum     { border-color: #7c3aed; color: #7c3aed; background: #f5f3ff; }
.tr-annot    { border-color: #f59e0b; color: #d97706; background: #fffbeb; }
.tr-except   { border-color: #dc2626; color: #dc2626; background: #fef2f2; }

/* primitive 类型（String/int/boolean...）不着色，保持纯文本 */
```

### 5.3 泛型处理

```javascript
// 输入: typeName = "List<Employee>", typeKind = "class"
// 渲染: List< [type-ref tr-class] Employee [/type-ref] >
function renderTypeName(attr) {
  if (!attr.isGeneric) return attr.typeName;
  // 简单泛型拆分：提取尖括号内的主类型
  const match = attr.typeName.match(/(.+)<(.+)>/);
  if (!match) return attr.typeName;
  return `${match[1]}&lt;<span class="type-ref tr-${attr.typeKind}">${match[2]}</span>&gt;`;
}
```

---

## 六、关系线渲染规范（从字段级别引出）

### 6.1 SVG Marker 定义（全局 defs，只定义一次）

```html
<!-- 放在 <svg> 根元素的 <defs> 里，所有关系线共用 -->

<!-- △ 空心三角 — 继承 / 实现 的终点端 (marker-end) -->
<marker id="m-tri-hollow" markerWidth="12" markerHeight="12"
        refX="11" refY="6" orient="auto-start-reverse" markerUnits="userSpaceOnUse">
  <path d="M1 1 L11 6 L1 11 Z" fill="#fff" stroke="#374151" stroke-width="1.3"/>
</marker>

<!-- ▸ 实心箭头 — 关联 / 依赖 的终点端 (marker-end) -->
<marker id="m-arrow-solid" markerWidth="10" markerHeight="10"
        refX="9" refY="5" orient="auto-start-reverse" markerUnits="userSpaceOnUse">
  <path d="M1 1 L9 5 L1 9 Z" fill="#374151"/>
</marker>

<!-- ◇ 空心菱形 — 聚合 的起点端 (marker-start) -->
<marker id="m-dia-empty" markerWidth="12" markerHeight="12"
        refX="1" refY="6" orient="auto" markerUnits="userSpaceOnUse">
  <path d="M1 6 L6 1 L11 6 L6 11 Z" fill="#fff" stroke="#374151" stroke-width="1.3"/>
</marker>

<!-- ◆ 实心菱形 — 组合 的起点端 (marker-start) -->
<marker id="m-dia-solid" markerWidth="12" markerHeight="12"
        refX="1" refY="6" orient="auto" markerUnits="userSpaceOnUse">
  <path d="M1 6 L6 1 L11 6 L6 11 Z" fill="#374151" stroke="#374151" stroke-width="1"/>
</marker>
```

### 6.2 6 种关系线参数表

| # | 关系名 | 线型 (`stroke-dasharray`) | 起点 marker (`marker-start`) | 终点 marker (`marker-end`) | 方向语义 | 代码识别 |
|---|--------|--------------------------|-------------------------------|-----------------------------|---------|---------|
| 1 | **继承 Generalization** | `"none"` (实线) | 无 | `url(#m-tri-hollow)` △空心三角 | 子类 → 父类 | `extends` |
| 2 | **实现 Realization** | `"6,3"` (虚线) | 无 | `url(#m-tri-hollow)` △空心三角 | 实现类 → 接口 | `implements` |
| 3 | **关联 Association** | `"none"` (实线) | 无 | `url(#m-arrow-solid)` ▸实心箭头 | A 持有 B | 成员变量字段 |
| 4 | **聚合 Aggregation** | `"none"` (实线) | `url(#m-dia-empty)` ◇空心菱形 | `url(#m-arrow-solid)` ▸实心箭头 | 整体 → 部分 | 外部注入(setter/构造) |
| 5 | **组合 Composition** | `"none"` (实线) | `url(#m-dia-solid)` ◆实心菱形 | `url(#m-arrow-solid)` ▸实心箭头 | 整体 → 部分(绑定) | 内部 `new` |
| 6 | **依赖 Dependency** | `"5,3"` (虚线) | 无 | `url(#m-arrow-solid)` ▸实心箭头 | 依赖者 → 被依赖 | 方法参数/局部变量 |

### 6.3 关系线起点的精确定位（关键）

**这是本规范最关键的规则：**

```
传统做法（不推荐）:
  Customer ────────────────→ Order
  ↑ 从类的外边框中心出发

本规范做法（必须遵守）:
  Customer
  ├─ - currentOrder: [Order] ──→ Order   ← 从 [Order] 类型框的右侧中点出发
  ├─ - members: [Employee] ───→ Employee ← 从 [Employee] 类型框的右侧中点出发
  ├─ - text: String                    ← primitive 类型不发连线
```

**定位算法伪代码：**

```javascript
/**
 * 计算一条关系线的 SVG 坐标
 * @param {Object} rel - 关系对象 { from, to, fromAttrIndex, type }
 * @param {Object[]} classes - 所有类节点数据
 * @returns {{ x1,y1,x2,y2, markerStart, markerEnd, dashArray }}
 */
function computeLineCoords(rel, classes) {
  const sourceClass = classes.find(c => c.id === rel.from);
  const targetClass = classes.find(c => c.id === rel.to);

  // ── 终点：目标类节点左侧中点（统一） ──
  const x2 = targetClass.x;
  const y2 = targetClass.y + sourceClass.height / 2; // 近似垂直居中对齐

  // ── 起点：取决于关系类型 ──
  let x1, y1;

  if (['inherit', 'implement'].includes(rel.type)) {
    // 继承/实现：从源类顶部中点出发
    x1 = sourceClass.x + sourceClass.width / 2;
    y1 = sourceClass.y;

  } else if (rel.type === 'depend') {
    // 依赖：从方法参数的类型框出发（或从方法区右侧）
    // 如果 rel.fromMethodIndex 存在，定位到对应方法行
    x1 = sourceClass.x + sourceClass.width;
    y1 = sourceClass.y + getNameAreaHeight(sourceClass)
         + getMethodLineY(sourceClass, rel.fromMethodIndex);

  } else {
    // 关联/聚合/组合：从属性字段内的类型框出发
    const attr = sourceClass.attributes[rel.fromAttrIndex];
    // 类型框位于属性区内，x ≈ 类左边界 + 属性文本偏移 + 类型框位置
    x1 = sourceClass.x + getTypeRefRightEdge(sourceClass, attr);
    y1 = sourceClass.y + getNameAreaHeight(sourceClass)
         + getAttributeLineCenterY(sourceClass, rel.fromAttrIndex);
  }

  // ── 组装参数 ──
  return {
    x1, y1, x2, y2,
    markerStart: rel.type === 'aggregate' ? 'url(#m-dia-empty)'
                : rel.type === 'compose'  ? 'url(#m-dia-solid)' : null,
    markerEnd: ['inherit','implement'].includes(rel.type) ? 'url(#m-tri-hollow)'
              : ['associate','depend','aggregate','compose'].includes(rel.type) ? 'url(#m-arrow-solid)'
              : null,
    dashArray: (rel.type === 'implement') ? '6,3'
               : (rel.type === 'depend')   ? '5,3'
               : 'none',
    strokeWidth: 1.4
  };
}
```

### 6.4 关系数据模型

```javascript
{
  id: "cust-order-assoc",
  from: "customer",              // 源类 ID
  to: "order",                   // 目标类 ID
  type: "associate",             // 关系类型枚举:
                                // "inherit" | "implement"
                                // | "associate" | "aggregate"
                                // | "compose" | "depend"

  // ── 起点精细化（可选但推荐） ──
  fromAttrIndex: 0,              // 源类的第几个属性（从 0 开始）
                                 // 用于关联/聚合/组合的精确起点定位
  fromMethodIndex: null,         // 源类的第几个方法（用于依赖）
  label: null,                   // 关系线上的标签文字（可选）
  multiplicity: null,            // 多重性如 "1..*"（可选）
}
```

---

## 七、折叠 / 展开 行为

### 7.1 状态定义

```javascript
const NodeState = {
  EXPANDED: 'expanded',   // 全部 4 区可见
  COLLAPSED: 'collapsed'  // 仅名称栏可见
};
```

### 7.2 切换操作

```javascript
function toggleNode(nodeId) {
  const el = document.querySelector(`.uml-node[data-id="${nodeId}"]`);
  const isCollapsed = el.classList.contains('collapsed');

  if (isCollapsed) {
    // 展开：恢复所有区域
    el.classList.remove('collapsed');
    // 显示分隔线和内容区的 display
    el.querySelectorAll('.un-separator, .un-section').forEach(s => s.style.display = '');
  } else {
    // 折叠：只保留名称栏
    el.classList.add('collapsed');
    // 隐藏所有分隔线和内容区
    el.querySelectorAll('.un-separator, .un-section').forEach(s => s.style.display = 'none');
  }
}
```

### 7.3 CSS 折叠态

```css
.uml-node.collapsed {
  /* 折叠时只保留名称栏的高度 */
  /* 其他区域被 display:none 隐藏，不需要额外样式 */
}
.uml-node.collapsed .un-separator,
.uml-node.collapsed .un-section {
  display: none;
}
```

---

## 八、高度自动计算规则

### 8.1 总高度公式

```
totalHeight =
    nameAreaHeight()        // 名称栏：自适应（stereotype? + classname + desc 各一行）
  + separatorHeight          // 1px（或 0 如果折叠）
  + attributesAreaHeight()   // 属性区：max(属性行数 × lineHeight, 10px_min)
  + separatorHeight
  + methodsAreaHeight()      // 方法区：max(方法行数 × lineHeight, 10px_min)
  + separatorHeight
  + descriptionAreaHeight()  // 描述区：有文本时自适应，否则 10px_min
```

### 8.2 各区域详细计算

| 区域 | 高度计算方式 | 最小值 | 行高 |
|------|------------|--------|------|
| 名称栏 | `(stereotype?14:0) + 22(desc) + padding(12~16)` | ~38~48px | — |
| 属性区 | `attributes.length > 0 ? (attrCount × 22px + padding) : 0` | **10px**（空时保底） | 22px/行 |
| 方法区 | `methods.length > 0 ? (methodCount × 22px + padding) : 0` | **10px**（空时保底） | 22px/行 |
| 描述区 | `description ? (textLines × 20px + padding) : 0` | **10px**（空时保底） | ~20px/行 |

### 8.3 实现注意（防变形）

- **绝对不要给 `.uml-node` 设固定的 `height` 值**
- **绝对不要用 `overflow:hidden` 来裁剪超出的内容**（应该让高度自然扩展）
- 如果使用 SVG 渲染节点（而非 DOM），每个区域的 `<rect>` 和 `<foreignObject>` 高度都必须动态计算
- 在 JavaScript 渲染引擎中，先创建临时 DOM 测量文本尺寸，再设置最终高度

---

## 九、渲染伪代码（完整流程）

```javascript
function renderDiagram(classes, relationships, containerEl) {

  // ═══ Step 1: 定义 SVG markers（一次性） ═══
  appendMarkerDefs(containerEl);

  // ═══ Step 2: 渲染所有类节点 ═══
  classes.forEach(cls => {
    const nodeEl = createNodeElement(cls);  // 按 §三 的 DOM 结构生成
    containerEl.appendChild(nodeEl);
    // 记录节点位置信息供关系线使用
    cls._el = nodeEl;
    cls._rect = nodeEl.getBoundingClientRect();
  });

  // ═══ Step 3: 渲染所有关系线 ═══
  relationships.forEach(rel => {
    const coords = computeLineCoords(rel, classes);  // 按 §6.3 计算
    const lineEl = createSVGLine(coords);            // 用计算的坐标画线
    containerEl.appendChild(lineEl);
  });

  // ═══ Step 4: 绑定交互事件 ═══
  bindInteractions(containerEl);  // 双击折叠/拖拽/搜索高亮等
}
```

---

## 十、质量控制检查清单

渲染完成后，逐项自查：

### 节点级别
- [ ] **stereotype 文字**是否 10px / #999999（不是其他大小/颜色）
- [ ] **类名**是否 15px 加粗 / 黑色（或核心类琥珀色）
- [ ] **中文描述**是否 15px 常规 / 居中
- [ ] **抽象类名**是否斜体
- [ ] **类型配色**是否符合 §4.1 表格（边框色 + 填充色匹配）
- [ ] **核心类**是否有琥珀发光叠加（且类名变为琥珀色）
- [ ] **各区域分隔线**是否可见（1px #d1d5db）
- [ ] **空区域**是否有 10px 最小高度（不会塌成 0）
- [ ] **节点高度**是否由内容正确撑开（无文字溢出到外面）

### 字段着色级别
- [ ] **引用类型的字段**是否用了 `.type-ref` 包裹
- [ ] **type-ref 颜色**是否匹配被引用类型的边框色
- [ ] **primitive 类型**（String/int 等）是否**未**包裹 type-ref

### 关系线级别
- [ ] **继承/实现**是否用空心三角△（marker-end），方向朝父类/接口
- [ ] **实现**是否虚线（dash 6,3），继承是否实线
- [ ] **关联**是否实线 + 实心箭头▸
- [ ] **聚合**是否 marker-start=空心菱形◇（在整体侧/字段侧）
- [ ] **组合**是否 marker-start=实心菱形◆（在整体侧/字段侧）
- [ ] **依赖**是否虚线（dash 5,3）+ 实心箭头▸
- [ ] **关联/聚合/组合的线起点**是否从**字段内的类型框**发出（不是从类外边框）
- [ ] **菱形和三角没有混用**（最常见的 bug：聚合/组合误用了继承的三角）

---

## 十一、与其他 Skill 的关系

| 本规范的定位 | 关联 Skill | 关系说明 |
|------------|-----------|---------|
| **本规范**：单节点 + 单线条的精确视觉规则 | 「类图制作规范手册-skill.md」 | 手册定义 UML 语义（什么是什么）；本规范定义**怎么画出来**（像素级 CSS/SVG） |
| **本规范**：组件级渲染约束 | 「二维画布类图实现专家-skill.md」 | 专家负责**整张图的布局算法 + 画布交互**；本规范提供专家调用时需要的**单节点渲染函数**和**单线条坐标计算函数** |
| **本规范**：配色 + 着色 + 线条 | 「类图配色卡.html」 | 配色卡是可视化参考；本文档是**可供代码执行的确定性规范** |
| **本规范**：关系线教学 | 「类图关系线教学.html」 | 教学文档解释"为什么这样画"；本规范规定"代码怎么写才能画出这个效果" |

---

## 附录 A：完整 CSS 变量集（可直接复制到项目中）

```css
:root {
  /* ─── 类型配色 ─── */
  --uml-border-class:   #1e40af;  --uml-bg-class:   #eff6ff;  --uml-text-class:   #1e40af;
  --uml-border-iface:   #16a34a;  --uml-bg-iface:   #f0fdf4;  --uml-text-iface:   #16a34a;
  --uml-border-abs:     #60a5fa;  --uml-bg-abs:     #eff6ff;  --uml-text-abs:     #2563eb;
  --uml-border-enum:    #7c3aed;  --uml-bg-enum:    #f5f3ff;  --uml-text-enum:    #7c3aed;
  --uml-border-annot:   #f59e0b;  --uml-bg-annot:   #fffbeb;  --uml-text-annot:   #d97706;
  --uml-border-except:  #dc2626;  --uml-bg-except:  #fef2f2;  --uml-text-except:  #dc2626;

  /* ─── 核心叠加 ─── */
  --uml-core-glow: 0 0 0 3px rgba(245,158,11,.35), 0 0 14px 3px rgba(245,158,11,.18);
  --uml-core-text: #b45309;

  /* ─── 尺寸 ─── */
  --uml-stereotype-fs: 10px;
  --uml-stereotype-clr: #999999;
  --uml-name-fs: 15px;
  --uml-desc-fs: 15px;
  --uml-content-fs: 12.5px;
  --uml-empty-min-h: 10px;
  --uml-node-radius: 5px;
  --uml-sep-color: #d1d5db;

  /* ─── type-ref 字段引用框 ─── */
  --uml-ref-fontsize: 11.5px;
  --uml-ref-radius: 3px;
  --uml-ref-border-w: 1.2px;
}
```

---

## 附录 B：常见错误与修正

| 错误现象 | 原因 | 修正 |
|---------|------|------|
| 聚合/组合变成了三角 | `marker-end` 误用了 `#m-tri-hollow` | 应该用 `marker-start` + `#m-dia-empty` / `#m-dia-solid` |
| 实现和继承看起来一样 | 忘了加 `stroke-dasharray` | 实现 = 虚线 `6,3`；继承 = 实线（无 dash） |
| 关联和依赖分不清 | 只看了箭头没看线型 | 关联=实线+成员变量；依赖=虚线+方法参数 |
| 类名文字溢出到边框外面 | 给 `.uml-node` 设了固定 `height` | 删除 height，改用 `min-height` 让 flex 自动撑开 |
| 折叠时空区域还占很大空间 | 空区域没做 `display:none` | 折叠时隐藏 `.un-separator` + `.un-section` |
| 核心类和枚举撞色 | 都用了橙色 | 核心 = box-shadow 外框叠加（不换底色）；枚举 = 实心橙边框填充 |
| 关系线从类外框引出而不是字段 | 用的是类中心点坐标 | 改为从属性字段内 `.type-ref` 元素的位置计算起点 |
