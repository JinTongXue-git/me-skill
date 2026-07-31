// ═══════════════════════════════════════════════════════════════════════════
// UML 类图卡片数据实例（7 种类型）
// 每个实例严格遵循 uml-data-schema.js 的字段规范
// 所有字段均已填写，不需要的字段用空值填充，绝不省略字段
// ═══════════════════════════════════════════════════════════════════════════

const UML_CLASS_INSTANCES = [

  // ═══════════════════════════════════════════════════════════════════════════
  // 1. Class — 普通类
  // ═══════════════════════════════════════════════════════════════════════════
  {
    id: "cls-customer",
    type: "class",
    name: "Customer",
    cnName: "客户",
    stereotype: "",
    description: "聚合根实体",
    isCore: false,
    attributes: [
      { visibility: "-", text: "id : Long", typeRef: null },
      { visibility: "-", text: "name : String", typeRef: null },
      { visibility: "-", text: "currentOrder : ", typeRef: { name: "Order", type: "class" } }
    ],
    methods: [
      { visibility: "+", text: "placeOrder()", isAbstract: false },
      { visibility: "+", text: "getName() : String", isAbstract: false }
    ],
    emptyHints: { attributes: "", methods: "", description: "" },
    style: {
      card: { minWidth: 170, borderColor: "#1e40af", borderWidth: 2, borderStyle: "solid", borderRadius: 5, bgColor: "#ffffff" },
      nameBar: { bgColor: "#eff6ff", borderBottomColor: "#93c5fd", borderBottomWidth: 1, padding: "7px 10px 5px" },
      stereotypeFont: { size: 10, weight: "400", color: "#999999", lineHeight: 1.3, letterSpacing: 0.5, fontFamily: "-apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif" },
      nameFont: { size: 15, weight: "bold", color: "#1e40af", lineHeight: 1.35, fontFamily: "-apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif", isItalic: false },
      cnNameFont: { size: 15, weight: "400", color: "#374151", lineHeight: 1.35, fontFamily: "-apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif" },
      attrFont: { size: 12.5, weight: "400", color: "#374151", lineHeight: 1.75, fontFamily: "'SF Mono', 'Cascadia Code', 'Consolas', monospace" },
      methodFont: { size: 12.5, weight: "400", color: "#374151", lineHeight: 1.75, fontFamily: "'SF Mono', 'Cascadia Code', 'Consolas', monospace", isItalic: false },
      descFont: { size: 13, weight: "400", color: "#6b7280", lineHeight: 1.5, fontFamily: "-apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif" },
      emptyHintFont: { size: 12.5, weight: "400", color: "#9ca3ab", lineHeight: 1.75, fontFamily: "'SF Mono', 'Cascadia Code', 'Consolas', monospace" },
      separator: { color: "#d1d5db", width: 1 },
      emptyMinHeight: 10,
      contentPadding: "5px 9px",
      typeRef: { borderColor: "#1e40af", bgColor: "#eff6ff", textColor: "#1e40af", fontSize: 11.5, fontWeight: "600", borderRadius: 3, padding: "0 4px", borderWidth: 1.2 },
      coreOverlay: { glowColor: "rgba(245,158,11,.35)", glowSpread: 3, glowBlur: 14, nameColorOverride: "#b45309" }
    }
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // 2. Interface — 接口
  // ═══════════════════════════════════════════════════════════════════════════
  {
    id: "cls-chatclient",
    type: "interface",
    name: "ChatClient",
    cnName: "聊天客户端（主接口）",
    stereotype: "«interface»",
    description: "Spring AI 2.0 主 API 入口",
    isCore: false,
    attributes: [],
    methods: [
      { visibility: "+", text: "prompt() : RequestSpec", isAbstract: false },
      { visibility: "+", text: "call() : ResponseSpec", isAbstract: false },
      { visibility: "+", text: "stream() : StreamSpec", isAbstract: false }
    ],
    emptyHints: { attributes: "— 接口无字段 —", methods: "", description: "" },
    style: {
      card: { minWidth: 170, borderColor: "#16a34a", borderWidth: 2, borderStyle: "solid", borderRadius: 5, bgColor: "#ffffff" },
      nameBar: { bgColor: "#f0fdf4", borderBottomColor: "#86efac", borderBottomWidth: 1, padding: "7px 10px 5px" },
      stereotypeFont: { size: 10, weight: "400", color: "#999999", lineHeight: 1.3, letterSpacing: 0.5, fontFamily: "-apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif" },
      nameFont: { size: 15, weight: "bold", color: "#16a34a", lineHeight: 1.35, fontFamily: "-apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif", isItalic: false },
      cnNameFont: { size: 15, weight: "400", color: "#374151", lineHeight: 1.35, fontFamily: "-apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif" },
      attrFont: { size: 12.5, weight: "400", color: "#374151", lineHeight: 1.75, fontFamily: "'SF Mono', 'Cascadia Code', 'Consolas', monospace" },
      methodFont: { size: 12.5, weight: "400", color: "#374151", lineHeight: 1.75, fontFamily: "'SF Mono', 'Cascadia Code', 'Consolas', monospace", isItalic: false },
      descFont: { size: 13, weight: "400", color: "#6b7280", lineHeight: 1.5, fontFamily: "-apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif" },
      emptyHintFont: { size: 12.5, weight: "400", color: "#9ca3ab", lineHeight: 1.75, fontFamily: "'SF Mono', 'Cascadia Code', 'Consolas', monospace" },
      separator: { color: "#d1d5db", width: 1 },
      emptyMinHeight: 10,
      contentPadding: "5px 9px",
      typeRef: { borderColor: "#16a34a", bgColor: "#f0fdf4", textColor: "#16a34a", fontSize: 11.5, fontWeight: "600", borderRadius: 3, padding: "0 4px", borderWidth: 1.2 },
      coreOverlay: { glowColor: "rgba(245,158,11,.35)", glowSpread: 3, glowBlur: 14, nameColorOverride: "#b45309" }
    }
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // 3. Abstract — 抽象类
  // ═══════════════════════════════════════════════════════════════════════════
  {
    id: "cls-abstract-advisor",
    type: "abstract",
    name: "AbstractAdvisor",
    cnName: "抽象顾问基类",
    stereotype: "",
    description: "Advisor 链元素基类",
    isCore: false,
    attributes: [
      { visibility: "#", text: "order : int", typeRef: null },
      { visibility: "#", text: "name : String", typeRef: null }
    ],
    methods: [
      { visibility: "#", text: "getOrder() : int", isAbstract: false },
      { visibility: "#", text: "adviseCall(...)", isAbstract: true }
    ],
    emptyHints: { attributes: "", methods: "", description: "" },
    style: {
      card: { minWidth: 170, borderColor: "#60a5fa", borderWidth: 2, borderStyle: "solid", borderRadius: 5, bgColor: "#ffffff" },
      nameBar: { bgColor: "#eff6ff", borderBottomColor: "#93c5fd", borderBottomWidth: 1, padding: "7px 10px 5px" },
      stereotypeFont: { size: 10, weight: "400", color: "#999999", lineHeight: 1.3, letterSpacing: 0.5, fontFamily: "-apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif" },
      nameFont: { size: 15, weight: "bold", color: "#2563eb", lineHeight: 1.35, fontFamily: "-apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif", isItalic: true },
      cnNameFont: { size: 15, weight: "400", color: "#374151", lineHeight: 1.35, fontFamily: "-apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif" },
      attrFont: { size: 12.5, weight: "400", color: "#374151", lineHeight: 1.75, fontFamily: "'SF Mono', 'Cascadia Code', 'Consolas', monospace" },
      methodFont: { size: 12.5, weight: "400", color: "#374151", lineHeight: 1.75, fontFamily: "'SF Mono', 'Cascadia Code', 'Consolas', monospace", isItalic: true },
      descFont: { size: 13, weight: "400", color: "#6b7280", lineHeight: 1.5, fontFamily: "-apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif" },
      emptyHintFont: { size: 12.5, weight: "400", color: "#9ca3ab", lineHeight: 1.75, fontFamily: "'SF Mono', 'Cascadia Code', 'Consolas', monospace" },
      separator: { color: "#d1d5db", width: 1 },
      emptyMinHeight: 10,
      contentPadding: "5px 9px",
      typeRef: { borderColor: "#60a5fa", bgColor: "#eff6ff", textColor: "#2563eb", fontSize: 11.5, fontWeight: "600", borderRadius: 3, padding: "0 4px", borderWidth: 1.2 },
      coreOverlay: { glowColor: "rgba(245,158,11,.35)", glowSpread: 3, glowBlur: 14, nameColorOverride: "#b45309" }
    }
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // 4. Enum — 枚举
  // ═══════════════════════════════════════════════════════════════════════════
  {
    id: "cls-order-status",
    type: "enum",
    name: "OrderStatus",
    cnName: "订单状态",
    stereotype: "«enum»",
    description: "有限状态值集合",
    isCore: false,
    attributes: [
      { visibility: "", text: "PENDING", typeRef: null },
      { visibility: "", text: "PAID", typeRef: null },
      { visibility: "", text: "SHIPPED", typeRef: null },
      { visibility: "", text: "COMPLETED", typeRef: null }
    ],
    methods: [
      { visibility: "+", text: "next() : OrderStatus", isAbstract: false }
    ],
    emptyHints: { attributes: "", methods: "", description: "" },
    style: {
      card: { minWidth: 170, borderColor: "#7c3aed", borderWidth: 2, borderStyle: "solid", borderRadius: 5, bgColor: "#ffffff" },
      nameBar: { bgColor: "#f5f3ff", borderBottomColor: "#c4b5fd", borderBottomWidth: 1, padding: "7px 10px 5px" },
      stereotypeFont: { size: 10, weight: "400", color: "#999999", lineHeight: 1.3, letterSpacing: 0.5, fontFamily: "-apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif" },
      nameFont: { size: 15, weight: "bold", color: "#7c3aed", lineHeight: 1.35, fontFamily: "-apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif", isItalic: false },
      cnNameFont: { size: 15, weight: "400", color: "#374151", lineHeight: 1.35, fontFamily: "-apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif" },
      attrFont: { size: 12.5, weight: "400", color: "#374151", lineHeight: 1.75, fontFamily: "'SF Mono', 'Cascadia Code', 'Consolas', monospace" },
      methodFont: { size: 12.5, weight: "400", color: "#374151", lineHeight: 1.75, fontFamily: "'SF Mono', 'Cascadia Code', 'Consolas', monospace", isItalic: false },
      descFont: { size: 13, weight: "400", color: "#6b7280", lineHeight: 1.5, fontFamily: "-apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif" },
      emptyHintFont: { size: 12.5, weight: "400", color: "#9ca3ab", lineHeight: 1.75, fontFamily: "'SF Mono', 'Cascadia Code', 'Consolas', monospace" },
      separator: { color: "#d1d5db", width: 1 },
      emptyMinHeight: 10,
      contentPadding: "5px 9px",
      typeRef: { borderColor: "#7c3aed", bgColor: "#f5f3ff", textColor: "#7c3aed", fontSize: 11.5, fontWeight: "600", borderRadius: 3, padding: "0 4px", borderWidth: 1.2 },
      coreOverlay: { glowColor: "rgba(245,158,11,.35)", glowSpread: 3, glowBlur: 14, nameColorOverride: "#b45309" }
    }
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // 5. Annotation — 注解
  // ═══════════════════════════════════════════════════════════════════════════
  {
    id: "cls-tool-annot",
    type: "annotation",
    name: "@Tool",
    cnName: "工具注解",
    stereotype: "@Annotation",
    description: "标记方法为可调用工具",
    isCore: false,
    attributes: [
      { visibility: "", text: "String description()", typeRef: null },
      { visibility: "", text: 'String name() default ""', typeRef: null }
    ],
    methods: [],
    emptyHints: { attributes: "", methods: "", description: "" },
    style: {
      card: { minWidth: 170, borderColor: "#f59e0b", borderWidth: 2, borderStyle: "solid", borderRadius: 5, bgColor: "#ffffff" },
      nameBar: { bgColor: "#fffbeb", borderBottomColor: "#fde68a", borderBottomWidth: 1, padding: "7px 10px 5px" },
      stereotypeFont: { size: 10, weight: "400", color: "#999999", lineHeight: 1.3, letterSpacing: 0.5, fontFamily: "-apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif" },
      nameFont: { size: 15, weight: "bold", color: "#d97706", lineHeight: 1.35, fontFamily: "-apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif", isItalic: false },
      cnNameFont: { size: 15, weight: "400", color: "#374151", lineHeight: 1.35, fontFamily: "-apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif" },
      attrFont: { size: 12.5, weight: "400", color: "#374151", lineHeight: 1.75, fontFamily: "'SF Mono', 'Cascadia Code', 'Consolas', monospace" },
      methodFont: { size: 12.5, weight: "400", color: "#374151", lineHeight: 1.75, fontFamily: "'SF Mono', 'Cascadia Code', 'Consolas', monospace", isItalic: false },
      descFont: { size: 13, weight: "400", color: "#6b7280", lineHeight: 1.5, fontFamily: "-apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif" },
      emptyHintFont: { size: 12.5, weight: "400", color: "#9ca3ab", lineHeight: 1.75, fontFamily: "'SF Mono', 'Cascadia Code', 'Consolas', monospace" },
      separator: { color: "#d1d5db", width: 1 },
      emptyMinHeight: 10,
      contentPadding: "5px 9px",
      typeRef: { borderColor: "#f59e0b", bgColor: "#fffbeb", textColor: "#d97706", fontSize: 11.5, fontWeight: "600", borderRadius: 3, padding: "0 4px", borderWidth: 1.2 },
      coreOverlay: { glowColor: "rgba(245,158,11,.35)", glowSpread: 3, glowBlur: 14, nameColorOverride: "#b45309" }
    }
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // 6. Exception — 异常
  // ═══════════════════════════════════════════════════════════════════════════
  {
    id: "cls-tool-exception",
    type: "exception",
    name: "ToolException",
    cnName: "工具调用异常",
    stereotype: "",
    description: "工具执行失败时抛出",
    isCore: false,
    attributes: [
      { visibility: "-", text: "toolName : String", typeRef: null }
    ],
    methods: [
      { visibility: "+", text: "getMessage() : String", isAbstract: false }
    ],
    emptyHints: { attributes: "", methods: "", description: "" },
    style: {
      card: { minWidth: 170, borderColor: "#dc2626", borderWidth: 2, borderStyle: "solid", borderRadius: 5, bgColor: "#ffffff" },
      nameBar: { bgColor: "#fef2f2", borderBottomColor: "#fecaca", borderBottomWidth: 1, padding: "7px 10px 5px" },
      stereotypeFont: { size: 10, weight: "400", color: "#999999", lineHeight: 1.3, letterSpacing: 0.5, fontFamily: "-apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif" },
      nameFont: { size: 15, weight: "bold", color: "#dc2626", lineHeight: 1.35, fontFamily: "-apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif", isItalic: false },
      cnNameFont: { size: 15, weight: "400", color: "#374151", lineHeight: 1.35, fontFamily: "-apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif" },
      attrFont: { size: 12.5, weight: "400", color: "#374151", lineHeight: 1.75, fontFamily: "'SF Mono', 'Cascadia Code', 'Consolas', monospace" },
      methodFont: { size: 12.5, weight: "400", color: "#374151", lineHeight: 1.75, fontFamily: "'SF Mono', 'Cascadia Code', 'Consolas', monospace", isItalic: false },
      descFont: { size: 13, weight: "400", color: "#6b7280", lineHeight: 1.5, fontFamily: "-apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif" },
      emptyHintFont: { size: 12.5, weight: "400", color: "#9ca3ab", lineHeight: 1.75, fontFamily: "'SF Mono', 'Cascadia Code', 'Consolas', monospace" },
      separator: { color: "#d1d5db", width: 1 },
      emptyMinHeight: 10,
      contentPadding: "5px 9px",
      typeRef: { borderColor: "#dc2626", bgColor: "#fef2f2", textColor: "#dc2626", fontSize: 11.5, fontWeight: "600", borderRadius: 3, padding: "0 4px", borderWidth: 1.2 },
      coreOverlay: { glowColor: "rgba(245,158,11,.35)", glowSpread: 3, glowBlur: 14, nameColorOverride: "#b45309" }
    }
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // 7. Core — 核心类（叠加在 Class 上，不替换类型底色）
  // ═══════════════════════════════════════════════════════════════════════════
  {
    id: "cls-chatmodel",
    type: "core",
    name: "ChatModel",
    cnName: "底层模型接口",
    stereotype: "",
    description: "核心抽象 — LLM 调用入口",
    isCore: true,
    attributes: [
      { visibility: "#", text: "options : ChatOptions", typeRef: null }
    ],
    methods: [
      { visibility: "+", text: "call() : ChatResponse", isAbstract: false },
      { visibility: "+", text: "stream() : Flux<ChatResponse>", isAbstract: false }
    ],
    emptyHints: { attributes: "", methods: "", description: "" },
    style: {
      card: { minWidth: 170, borderColor: "#1e40af", borderWidth: 2, borderStyle: "solid", borderRadius: 5, bgColor: "#ffffff" },
      nameBar: { bgColor: "#eff6ff", borderBottomColor: "#93c5fd", borderBottomWidth: 1, padding: "7px 10px 5px" },
      stereotypeFont: { size: 10, weight: "400", color: "#999999", lineHeight: 1.3, letterSpacing: 0.5, fontFamily: "-apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif" },
      nameFont: { size: 15, weight: "bold", color: "#1e40af", lineHeight: 1.35, fontFamily: "-apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif", isItalic: false },
      cnNameFont: { size: 15, weight: "400", color: "#374151", lineHeight: 1.35, fontFamily: "-apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif" },
      attrFont: { size: 12.5, weight: "400", color: "#374151", lineHeight: 1.75, fontFamily: "'SF Mono', 'Cascadia Code', 'Consolas', monospace" },
      methodFont: { size: 12.5, weight: "400", color: "#374151", lineHeight: 1.75, fontFamily: "'SF Mono', 'Cascadia Code', 'Consolas', monospace", isItalic: false },
      descFont: { size: 13, weight: "400", color: "#6b7280", lineHeight: 1.5, fontFamily: "-apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif" },
      emptyHintFont: { size: 12.5, weight: "400", color: "#9ca3ab", lineHeight: 1.75, fontFamily: "'SF Mono', 'Cascadia Code', 'Consolas', monospace" },
      separator: { color: "#d1d5db", width: 1 },
      emptyMinHeight: 10,
      contentPadding: "5px 9px",
      typeRef: { borderColor: "#1e40af", bgColor: "#eff6ff", textColor: "#1e40af", fontSize: 11.5, fontWeight: "600", borderRadius: 3, padding: "0 4px", borderWidth: 1.2 },
      // 核心类叠加：琥珀发光 + 类名颜色覆盖为琥珀色
      coreOverlay: { glowColor: "rgba(245,158,11,.35)", glowSpread: 3, glowBlur: 14, nameColorOverride: "#b45309" }
    }
  }
];

// ═══════════════════════════════════════════════════════════════════════════
// 类型引用映射表（被引用类型 → 颜色）
// 用于动态渲染属性中的类型引用框
// ═══════════════════════════════════════════════════════════════════════════
const TYPE_REF_COLORS = {
  class:      { borderColor: "#1e40af", bgColor: "#eff6ff", textColor: "#1e40af" },
  interface:  { borderColor: "#16a34a", bgColor: "#f0fdf4", textColor: "#16a34a" },
  abstract:   { borderColor: "#60a5fa", bgColor: "#eff6ff", textColor: "#2563eb" },
  enum:       { borderColor: "#7c3aed", bgColor: "#f5f3ff", textColor: "#7c3aed" },
  annotation: { borderColor: "#f59e0b", bgColor: "#fffbeb", textColor: "#d97706" },
  exception:  { borderColor: "#dc2626", bgColor: "#fef2f2", textColor: "#dc2626" }
};

// ═══════════════════════════════════════════════════════════════════════════
// 动态高度计算逻辑（供渲染器使用）
// 公式：区域高度 = 内容行数 × 固定行高 + 内边距上下
// 空区域高度 = emptyMinHeight（固定最小值，保证分隔线可见）
// ═══════════════════════════════════════════════════════════════════════════
function calcRegionHeight(itemCount, lineHeight, fontSize, paddingTopBottom, emptyMinHeight) {
  if (itemCount === 0) return emptyMinHeight;
  // 行高为倍数，实际像素高度 = fontSize × lineHeight
  const linePx = fontSize * lineHeight;
  // 内容总高度 = 行数 × 行高 + 上下内边距
  const padding = paddingTopBottom * 2;
  return itemCount * linePx + padding;
}
