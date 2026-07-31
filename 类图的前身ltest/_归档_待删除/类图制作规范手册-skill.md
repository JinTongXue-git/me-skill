---
name: Class Diagram Specification
description: 提供完整的UML类图（Class Diagram）绘制规范，包括类表示法、属性方法格式、关系语义等标准化定义，用于确保类图的可读性和一致性。
license: MIT
compatibility:
  - claude-code
  - cursor
  - windsurb
tools:
  - text
  - file_read
  - web_search
---
# 类图制作规范手册
## 概述
本技能提供完整的UML类图绘制规范，适用于软件架构设计、系统分析、代码生成等场景。规范基于UML 2.5.1标准，确保绘制的类图具有国际通用性和技术一致性。
## 类的表示法
### 基本结构
一个类在类图中用一个矩形表示，通常分为三个区域：
```
┌─────────────────────┐
│ **类名**             │ ← 类名区域（Name Compartment）
├─────────────────────┤
│ - 属性1: 类型        │ ← 属性区域（Attribute Compartment）
│ + 属性2: 类型 = 默认值│
├─────────────────────┤
│ + 方法1(): 返回类型  │ ← 方法区域（Operation Compartment）
│ # 方法2(参数): void  │
└─────────────────────┘
```
### 类名区域
- **普通类**：直接书写类名，采用PascalCase命名法（如 `UserService`）
- **抽象类**：类名使用斜体表示（如 `*AbstractRepository*`）
- **接口**：在类名上方添加 `<<interface>>` 构造型，或使用圆圈表示法
- **泛型类**：在类名后添加泛型参数（如 `List<T>`）
### 属性区域
属性格式：`[可见性] 属性名: 类型 [= 默认值] [{特性}]`
**可见性符号：**
- `+` Public（公有）：任何类都可以访问
- `-` Private（私有）：只有本类内部可以访问
- `#` Protected（保护）：本类及其子类可以访问
- `~` Package（包内可见）：同一个包内的类可以访问
**示例：**
```
- username: String
- age: int = 18
# email: String {readOnly}
~ items: List<Item> = new ArrayList<>()
```
### 方法区域
方法格式：`[可见性] 方法名([参数列表]): 返回类型 [{特性}]`
**参数格式：** `参数名: 类型`
**示例：**
```
+ getUserById(id: int): User
+ validatePassword(password: String): boolean
# calculateTotal(): BigDecimal {abstract}
~ save(): void
```
## 类之间的关系
### 1. 继承/泛化（Generalization）
**表示：** 空心三角形箭头，从子类指向父类
**语义：** "是一个"（is-a）关系，子类继承父类的属性和方法
```
        父类
          ↑
   空心三角形
          |
        子类
```
### 2. 实现（Realization）
**表示：** 虚线空心三角形箭头，从实现类指向接口
**语义：** 类实现接口定义的所有方法
```
   <<interface>>
          ↑
   虚线空心三角形
          |
        实现类
```
### 3. 关联（Association）
**表示：** 实线箭头，可带导航性和多重性
**语义：** 类之间的结构关系，一个类的对象与另一个类的对象相关
**基本形式：**
```
ClassA ─────> ClassB
```
**带导航性：**
```
ClassA ─────▶ ClassB  （单向关联，A知道B，B不知道A）
ClassA ◀────▶ ClassB  （双向关联）
```
**带多重性：**
```
User ──────▶ Order
1         0..*
```
- `1`：一个且仅一个
- `0..1`：零个或一个
- `*` 或 `0..*`：零个或多个
- `1..*`：一个或多个
- `n..m`：n到m个（如 `2..4`）
**带角色名：**
```
Company ──────▶ Person
employer    employee
```
### 4. 聚合（Aggregation）
**表示：** 空心菱形箭头，从整体指向部分
**语义：** "拥有"关系，整体与部分可以独立存在
```
  Department
      ◇
      |
      ▼
   Employee
```
### 5. 组合（Composition）
**表示：** 实心菱形箭头，从整体指向部分
**语义：** "包含"关系，部分不能脱离整体独立存在
```
    Order
      ◆
      |
      ▼
  OrderItem
```
### 6. 依赖（Dependency）
**表示：** 虚线箭头，从依赖类指向被依赖类
**语义：** 一个类的变化会影响另一个类，通常是方法参数、局部变量、静态方法调用等
```
Service ─ - - - ▶ Repository
```
## 特殊表示法
### 静态成员
在属性或方法名称下添加下划线：
```
- MAX_SIZE: int
+ getInstance(): Singleton
```
### 抽象方法
在方法名称后添加 `{abstract}` 特性，或使用斜体：
```
# calculate(): BigDecimal {abstract}
_# validate(): boolean_
```
### 接口方法
接口中所有方法默认为公有抽象方法，通常不写可见性符号：
```
<<interface>>
Repository
├─────────────────────┤
│ save(entity: T): void│
│ findById(id: ID): T  │
│ delete(id: ID): void │
└─────────────────────┘
```
## 绘图建议
### 布局原则
1. **层次化布局**：将抽象类、接口放在上层，具体实现在下层
2. **关系清晰**：避免交叉线，必要时使用折线
3. **分组相关**：将关系紧密的类放在相邻位置
4. **留白适当**：确保有足够的空间添加注释和标签
### 注释与说明
- 使用 `<<stereotype>>` 添加构造型说明
- 使用注释框（右上角折角）添加额外说明
- 对复杂关系添加文字说明
### 颜色与样式（可选）
- **抽象类/接口**：使用浅蓝色背景
- **具体类**：使用白色或浅灰色背景
- **异常类**：使用红色边框
- **工具类**：使用黄色背景
## 扩展规范：中英文双语类图
### 类节点格式
```
┌─────────────────────────────┐
│     **ClassName**           │
│      （中文类名）            │
├─────────────────────────────┤
│ **用途**：                   │
│ 该类用于处理用户认证逻辑，包  │
│ 括登录、注册、权限验证等功能。│
│                              │
│ **英文描述**：               │
│ This class handles user      │
│ authentication logic,        │
│ including login, register,   │
│ and permission verification. │
├─────────────────────────────┤
│ - username: String           │
│   （用户名）                  │
│ + login(): boolean           │
│   （执行登录操作）            │
└─────────────────────────────┘
```
### 关系描述
在关系线旁添加中英文标签：
```
       ┌─────────────┐
       │  继承自      │
       │ (inherits)  │
       └─────────────┘
            ↑
UserService ──────▶ BaseService
```
## 验证清单
在完成类图绘制后，检查以下项目：
- [ ] 所有类名使用PascalCase
- [ ] 可见性符号正确使用
- [ ] 关系箭头方向正确
- [ ] 多重性标注完整
- [ ] 没有不必要的交叉线
- [ ] 重要关系都有标签说明
- [ ] 图例清晰易懂
## 参考资料
1. UML 2.5.1 Specification - OMG
2. 《UML Distilled》- Martin Fowler
3. 《Applying UML and Patterns》- Craig Larman
