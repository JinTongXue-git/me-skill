# ChatClient 接口完全解读

> **依据**：Spring AI 2.0.0 GA 源码 `org.springframework.ai.chat.client.ChatClient` 及其实现类 `DefaultChatClient`
> **定位**：这是 Spring AI 2.0 的**主面向用户的 API 入口**——你写 Spring AI 应用时，90% 的代码从 `ChatClient` 开始。

---

## 一、ChatClient 是什么？—— 一句话

**ChatClient 是一个"无状态的 AI 对话客户端"，用流式（Fluent）API 让你像写句子一样构建一次 AI 请求并发送。**

它的核心设计哲学是：

```
你（开发者）→ ChatClient.fluent API → 内部组装 Prompt + Advisor链 → ChatModel（真正调AI模型）→ 返回结果
```

你不需要知道 `Prompt` 怎么拼、`Message` 怎么组装、`Advisor` 链怎么跑——**ChatClient 把这些都封装成了一串方法调用**。

---

## 二、怎么拿到一个 ChatClient？—— 4 个静态工厂方法

`ChatClient` 是接口，不能用 `new`。它提供了 4 个静态方法来创建实例，全部最终都走 `builder().build()`：

### 2.1 最简方式

```java
// 只需要一个 ChatModel，其他全默认
ChatClient client = ChatClient.create(chatModel);
// 等价于：create(chatModel, ObservationRegistry.NOOP)
```

- **参数**：`ChatModel chatModel` — 必须有，这是真正跟 AI 打交道的底层模型接口
- **返回**：一个配置好默认值的 `DefaultChatClient` 实例

### 2.2 带观察注册表

```java
// 自定义 Micrometer 观察注册表（用于监控/追踪）
ChatClient client = ChatClient.create(chatModel, observationRegistry);
// 内部还是走 builder(chatModel, observationRegistry, null, null).build()
```

- **新增参数**：`ObservationRegistry observationRegistry` — Micrometer 框架的观测注册表，用于收集调用指标

### 2.3 全参数 create

```java
ChatClient client = ChatClient.create(
    chatModel,                          // 必须：底层模型
    observationRegistry,                // 必须：观测注册表
    chatClientObservationConvention,    // 可选：自定义 ChatClient 层面的观测约定
    advisorObservationConvention        // 可选：自定义 Advisor 链层面的观测约定
);
```

- **两个 Convention 参数**都是 `@Nullable`，传 `null` 就用默认值
- 最终调用 `builder(...).build()`

### 2.4 builder 方式（最灵活）

```java
// 最简 builder
ChatClient.Builder builder = ChatClient.builder(chatModel);

// 带 observation 和 convention
ChatClient.Builder builder = ChatClient.builder(
    chatModel,
    observationRegistry,
    chatClientObservationConvention,
    advisorObservationConvention
);

// 最完整版——还能自定义 ToolCallingAdvisor 的构建器
ChatClient.Builder builder = ChatClient.builder(
    chatModel,
    observationRegistry,
    chatClientObservationConvention,
    advisorObservationConvention,
    toolCallingAdvisorBuilder   // 可选，null 则自动创建默认的
);
```

**为什么有 `builder()` 而不是直接 `create()`？**

因为 `Builder` 让你在 `build()` 之前设置**默认值**：
- 默认 system 提示词（`defaultSystem()`）
- 默认 user 提示词（`defaultUser()`）
- 默认工具（`defaultTools()`）
- 默认 Advisor 链（`defaultAdvisors()`）
- 默认模型选项（`defaultOptions()`）

这些默认值会**复制到每次 `prompt()` 调用中**，避免重复配置。

### 2.5 mutate() —— 从已有实例派生新实例

```java
// 基于当前 client 的默认配置，生成一个新的 Builder
ChatClient.Builder newBuilder = client.mutate();
// 你可以修改一些默认值，然后 build() 出来一个"变种" client
ChatClient variant = newBuilder.defaultSystem("你是翻译专家").build();
```

- **用途**：当你已经有一个配好默认值的 `ChatClient`，想在此基础上微调出一个变体（比如换个 system prompt），而不影响原始实例。
- `ChatClientRequestSpec` 上也有同名 `mutate()` 方法，作用类似。

---

## 三、Fluent API 主流程 —— 从 prompt() 到结果

整个 ChatClient 的使用就是一条链式调用：

```
ChatClient
  .prompt()                          ← 第1步：开启请求构建
    .system("你是助手")               ← 第2步（可选）：设系统提示词
    .user("翻译：{text}")             ← 第3步（可选）：设用户提示词
    .params(Map.of("text", "hello")) ← 第4步（可选）：填模板参数
    .tools(myTool)                   ← 第5步（可选）：挂工具
    .call()                          ← 第6步：选同步调用
      .content();                    ← 第7步：拿文本结果
```

或者流式版本：

```
ChatClient
  .prompt()
    .user("讲个故事")
    .stream()                        ← 选流式调用
      .content()                     ← Flux<String>，一个字一个字出来
```

**关键分叉点在第 6 步**：`.call()` 返回同步结果，`.stream()` 返回流式结果。下面详细拆解每一步涉及的接口。

---

## 四、8 个内部接口逐一讲解

`ChatClient` 接口内部定义了 **8 个嵌套接口（nested interface）**，每个都代表 fluent API 链上的一个"阶段"。理解了这 8 个接口，就理解了整个 API。

### 4.1 `ChatClientRequestSpec` —— 请求构建的"总枢纽"

```java
interface ChatClientRequestSpec {
    Builder mutate();
    // ─── Advisor 配置 ───
    ChatClientRequestSpec advisors(Consumer<AdvisorSpec> consumer);
    ChatClientRequestSpec advisors(Advisor... advisors);
    ChatClientRequestSpec advisors(List<Advisor> advisors);
    // ─── 消息 ───
    ChatClientRequestSpec messages(Message... messages);
    ChatClientRequestSpec messages(List<Message> messages);
    // ─── 模型选项 ───
    <B extends ChatOptions.Builder<?>> ChatClientRequestSpec options(B customizer);
    // ─── 工具 ───
    ChatClientRequestSpec tools(Object... tools);                    // ★ 2.0 新统一入口
    @Deprecated ChatClientRequestSpec toolCallbacks(ToolCallback...); // 旧API，3.0移除
    @Deprecated ChatClientRequestSpec toolCallbacks(List<ToolCallback>);
    @Deprecated ChatClientRequestSpec toolCallbacks(ToolCallbackProvider...);
    // ─── 工具上下文 ───
    ChatClientRequestSpec toolContext(Map<String, Object> toolContext);
    // ─── System 提示词（快捷方式） ───
    ChatClientRequestSpec system(String text);
    ChatClientRequestSpec system(Resource text, Charset charset);
    ChatClientRequestSpec system(Resource text);
    ChatClientRequestSpec system(Consumer<PromptSystemSpec> consumer);  // ★ 高级模式
    // ─── User 提示词（快捷方式） ───
    ChatClientRequestSpec user(String text);
    ChatClientRequestSpec user(Resource text, Charset charset);
    ChatClientRequestSpec user(Resource text);
    ChatClientRequestSpec user(Consumer<PromptUserSpec> consumer);       // ★ 高级模式
    // ─── 模板引擎 ───
    ChatClientRequestSpec templateRenderer(TemplateRenderer templateRenderer);
    // ─── 终结方法 ───
    CallResponseSpec call();          // 同步调用
    StreamResponseSpec stream();      // 流式调用
}
```

**这是整个 API 最核心的接口**——它是 `.prompt()` 返回的类型。你可以把它想象成一个"请求配置面板"，上面能设一切东西。

| 方法组 | 干什么的 | 典型用法 |
|--------|---------|---------|
| `advisors(..)` | 给这次请求挂 Advisor（如记忆、RAG检索、评估） | `.advisors(new QuestionAnswerAdvisor(vectorStore))` |
| `messages(..)` | 直接塞完整的 Message 对象数组 | `.messages(userMsg, systemMsg)` |
| `options(..)` | 定制模型参数（temperature、topP 等） | `.options(OAiChatOptions.builder().withTemperature(0.7))` |
| `tools(..)` | **2.0 统一工具注册**，接受任何形式 | `.tools(new MyTools(), existingCallback, myProvider)` |
| `toolContext(..)` | 给工具传上下文参数 | `.toolContext(Map.of("tenantId", "acme"))` |
| `system(..)` | 设系统提示词（4 种重载） | `.system("你是Java专家")` 或 `.system(s -> s.text("你是{role}").params(Map.of("role","老师")))` |
| `user(..)` | 设用户提示词（4 种重载） | `.user("解释{code}")` 或 `.user(u -> u.text("上传图片").media(image))` |
| `templateRenderer(..)` | 自定义模板渲染器（默认用 ST） | `.templateRenderer(myRenderer)` |
| `call()` | **终结方法**——发起同步请求，返回 `CallResponseSpec` | 见下方 CallResponseSpec |
| `stream()` | **终结方法**——发起流式请求，返回 `StreamResponseSpec` | 见下方 StreamResponseSpec |

**关于 `tools(Object...)` 的神奇之处**：

这个方法是 2.0 的**统一工具入口**，它能自动识别你传进来的东西是什么类型：

| 你传入的东西 | 它怎么处理 |
|-------------|-----------|
| `ToolCallback` 对象 | 直接注册为回调 |
| `ToolCallbackProvider` 对象 | 注册为 provider，懒加载 |
| `ToolCallback[]` 数组 | 拆开逐个注册 |
| `Collection` 集合 | 遍历逐个分发 |
| **普通 POJO（带 `@Tool` 注解的方法）** | 自动扫描生成 ToolCallback |

所以你可以混着用：`.tools(new DateTimeTools(), existingCallback, myProvider)`

**关于 `system(Consumer<...>)` 和 `user(Consumer<...>)` 的高级用法**：

这两个 Consumer 版本让你进入对应的 Spec 接口做更细粒度的配置（比如 user 里加图片/视频、设 metadata 等），而不是只传一串文字。

---

### 4.2 `PromptUserSpec` —— 用户消息的"高级配置面板"

```java
interface PromptUserSpec {
    PromptUserSpec text(String text);                              // 纯文字
    PromptUserSpec text(Resource text, Charset charset);            // 从资源读文字（指定编码）
    PromptUserSpec text(Resource text);                             // 从资源读文字（默认编码）
    PromptUserSpec params(Map<String, Object> p);                  // 批量填模板参数
    PromptUserSpec param(String k, Object v);                       // 单个填模板参数
    PromptUserSpec media(Media... media);                           // ★ 挂多媒体（图片/音频/视频）
    PromptUserSpec media(MimeType mimeType, URL url);              // 通过URL挂媒体
    PromptUserSpec media(MimeType mimeType, Resource resource);     // 通过Resource挂媒体
    PromptUserSpec metadata(Map<String, Object> metadata);          // 批量元数据
    PromptUserSpec metadata(String k, Object v);                    // 单个元数据
}
```

**什么时候用到它？** 当你不只是要发一段纯文本，而是要发**多模态消息**时。比如：

```java
.user(u -> u
    .text("这张图里有什么？")
    .media(MimeType.IMAGE_PNG, imageFile.toURI().toURL())   // 附上一张图
    .metadata(Map.of("source", "user-upload")))              // 附上元数据
```

**每个方法的含义**：

| 方法 | 用途 | 示例 |
|------|------|------|
| `text(String)` | 设用户文字内容 | `"帮我翻译 hello"` |
| `text(Resource, Charset)` | 从文件/资源读取用户文字（指定编码） | `new ClassPathResource("prompt.txt"), UTF_8` |
| `params(Map)` / `param(k,v)` | 填充模板变量（如 `"翻译：{word}"` 里的 `{word}`） | `Map.of("word", "hello")` |
| `media(Media...)` | 附上已有的 Media 对象 | `Media.builder().mimeType(...).data(...).build()` |
| `media(MimeType, URL)` | 通过 URL 附上媒体（如图片 URL） | `IMAGE_PNG, new URL("https://...")` |
| `media(MimeType, Resource)` | 通过 Resource 附上媒体 | `IMAGE_PNG, new ClassPathResource("photo.png")` |
| `metadata(..)` | 附上元数据标签 | `Map.of("lang", "en")` |

**注意**：和 `PromptSystemSpec` 相比，`PromptUserSpec` 多了 `media()` 方法——因为系统提示词通常不带多媒体，但用户消息经常需要附带图片/音视频。

---

### 4.3 `PromptSystemSpec` —— 系统提示词的"高级配置面板"

```java
interface PromptSystemSpec {
    PromptSystemSpec text(String text);                              // 纯文字
    PromptSystemSpec text(Resource text, Charset charset);            // 从资源读
    PromptSystemSpec text(Resource text);                             // 从资源读（默认编码）
    PromptSystemSpec params(Map<String, Object> p);                  // 批量模板参数
    PromptUserSpec param(String k, Object v);                         // 单个模板参数
    PromptSystemSpec metadata(Map<String, Object> metadata);         // 批量元数据
    PromptSystemSpec metadata(String k, Object v);                    //单个元数据
}
```

**和 PromptUserSpec 几乎一模一样，但没有 `media()` 方法。** 这是有意的——系统提示词（System Prompt）是给 AI 设定角色/行为规则的，通常不需要附图片。

典型用法：

```java
.system(s -> s
    .text("你是一个{name}，说话风格为{style}")
    .params(Map.of("name", "Java架构师", "style", "严谨专业"))
    .metadata(Map.of("version", "1.0")))
```

---

### 4.4 `AdvisorSpec` —— Advisor（顾问）配置面板

```java
interface AdvisorSpec {
    AdvisorSpec param(String k, Object v);           // 给 advisor 传参
    AdvisorSpec params(Map<String, Object> p);       // 批量传参
    AdvisorSpec advisors(Advisor... advisors);       // 挂 advisor（可变参数）
    AdvisorSpec advisors(List<Advisor> advisors);    // 挂 advisor（列表）
}
```

**Advisor 是什么？** Advisor（顾问）是 Spring AI 2.0 的核心拦截机制——它在请求到达 ChatModel **之前**和**之后**插入你的逻辑。常见 Advisor 包括：

| Advisor | 用途 |
|---------|------|
| `ToolCallingAdvisor` | 自动处理工具调用循环（AI说要调工具→执行工具→把结果喂回去→继续） |
| `QuestionAnswerAdvisor` | RAG 检索增强：先去 VectorStore 检索相关文档，再拼到 prompt 里 |
| `MessageChatMemoryAdvisor` | 对话记忆：自动维护聊天历史 |
| `VectorStoreChatMemoryAdvisor` | 向量化记忆 |

在 `ChatClientRequestSpec` 中通过 Consumer 使用：

```java
.advisors(a -> a
    .param("vectorStore", vectorStore)           // 传参给 QuestionAnswerAdvisor
    .advisors(new MessageChatMemoryAdvisor(chatMemory)))
```

---

### 4.5 `EntityParamSpec` —— 结构化输出的"行为开关"

```java
interface EntityParamSpec {
    EntityParamSpec useProviderStructuredOutput();   // 开启原生结构化输出
    EntityParamSpec validateSchema();                // 开启 JSON Schema 校验重试
}
```

**这是控制 `.entity()` 行为的两个开关**，只在 `CallResponseSpec.entity(type, consumer)` 中作为回调参数使用。

#### `useProviderStructuredOutput()` —— 原生结构化输出

- **默认关闭**。开启后，JSON Schema 会以** API 级约束**发给 AI 提供商（而不是塞进 prompt 文本里）。
- **好处**：模型原生支持结构化输出时，格式更可靠。
- **坑点**：
  - Ollama 的推理模式模型（如 qwen3:8b）可能返回纯文本而非 JSON → 导致反序列化失败
  - OpenAI 不接受顶层 JSON Array schema → 用 `List<T>` 会失败
- **建议**：配合 `validateSchema()` 一起用

#### `validateSchema()` —— Schema 校验+自动重试

- 开启后，如果模型返回的 JSON 不符合目标 Schema，会**自动把错误信息反馈给模型重试**
- 最多重试 3 次（`maxRepeatAttempts`，默认值）
- **不支持流式调用**（Streaming）

使用示例：

```java
.call()
.entity(Book.class, spec -> spec
    .useProviderStructuredOutput()   // 让 OpenAI 原生输出 JSON
    .validateSchema())               // 校验格式不对就重试
```

---

### 4.6 `CallResponseSpec` —— 同步调用的"结果处理中心"

```java
interface CallResponseSpec {
    // ─── 结构化输出（entity）───
    <T> @Nullable T entity(ParameterizedTypeReference<T> type, Consumer<EntityParamSpec> config);  // 带配置
    <T> @Nullable T entity(ParameterizedTypeReference<T> type);                                    // 简单版
    <T> @Nullable T entity(StructuredOutputConverter<T> converter, Consumer<EntityParamSpec> config); // 自定义转换器+配置
    <T> @Nullable T entity(StructuredOutputConverter<T> converter);                                  // 自定义转换器
    <T> @Nullable T entity(Class<T> type, Consumer<EntityParamSpec> config);                        // Class+配置
    <T> @Nullable T entity(Class<T> type);                                                          // Class简单版
    // ─── 原始响应 ───
    ChatClientResponse chatClientResponse();     // 完整包装响应
    @Nullable ChatResponse chatResponse();       // 底层 ChatResponse（含 metadata/token 用量等）
    @Nullable String content();                  // 只要文本内容（最常用！）
    // ─── 双结果（响应+实体）───
    <T> ResponseEntity<ChatResponse, T> responseEntity(Class<T> type, ...);          // 6种重载
}
```

**这是 `.call()` 返回的对象**。它提供了三种取结果的方式：

| 取法 | 返回什么 | 适用场景 |
|------|---------|---------|
| `.content()` | `String` | 我只要 AI 回复的文字（90% 场景用这个） |
| `.entity(Book.class)` | `Book` 对象（自动 JSON 反序列化） | 要结构化对象 |
| `.chatResponse()` | `ChatResponse`（完整对象） | 需要 token 用量、model 名称等元数据 |
| `.responseEntity(Book.class)` | `ResponseEntity<ChatResponse, Book>` | **既要**完整响应 **又要** 结构化对象 |

**entity 的多种重载**是为了适应不同场景：

| 重载 | 参数类型 | 含义 |
|------|---------|------|
| `entity(Class<T>)` | 普通 Class | 如 `Book.class`、`OrderDTO.class` |
| `entity(ParameterizedTypeReference<T>)` | 泛型类型引用 | 如 `new ParameterizedTypeReference<List<Book>>(){}` （解决泛型擦除） |
| `entity(StructuredOutputConverter<T>)` | 自定义转换器 | 你自己控制 JSON→Object 的逻辑 |

---

### 4.7 `StreamResponseSpec` —— 流式调用的"结果处理中心"

```java
interface StreamResponseSpec {
    Flux<ChatClientResponse> chatClientResponse();    // 完整流式响应
    Flux<ChatResponse> chatResponse();                 // 底层 ChatResponse 流
    Flux<String> content();                            // ★ 只要文本流（最常用！）
}
```

**这是 `.stream()` 返回的对象**。比 `CallResponseSpec` 简洁很多——因为流式场景下你通常只需要一种结果。

| 方法 | 返回类型 | 说明 |
|------|---------|------|
| `.content()` | `Flux<String>` | 一个 token 一个 token 地吐文字（**打字机效果**，最常用） |
| `.chatResponse()` | `Flux<ChatResponse>` | 每次 token 更新的完整 ChatResponse |
| `.chatClientResponse()` | `Flux<ChatClientResponse>` | 包装后的流式响应 |

**典型流式用法**：

```java
Flux<String> flux = chatClient.prompt()
    .user("讲一个关于Spring的故事")
    .stream()
    .content();

flux.subscribe(chunk -> System.out.print(chunk));  // 逐步打印
```

---

### 4.8 `Builder` —— 构建 ChatClient 的"工厂"

```java
interface Builder {
    // ─── 默认 Advisor ───
    Builder defaultAdvisors(Advisor... advisors);
    Builder defaultAdvisors(Consumer<AdvisorSpec> consumer);
    Builder defaultAdvisors(List<Advisor> advisors);
    // ─── 默认模型选项 ───
    Builder defaultOptions(ChatOptions.Builder chatOptions);
    // ─── 默认 User 提示词 ───
    Builder defaultUser(String text);
    Builder defaultUser(Resource text, Charset charset);
    Builder defaultUser(Resource text);
    Builder defaultUser(Consumer<PromptUserSpec> consumer);
    // ─── 默认 System 提示词 ───
    Builder defaultSystem(String text);
    Builder defaultSystem(Resource text, Charset charset);
    Builder defaultSystem(Resource text);
    Builder defaultSystem(Consumer<PromptSystemSpec> consumer);
    // ─── 默认模板引擎 ───
    Builder defaultTemplateRenderer(TemplateRenderer templateRenderer);
    // ─── 默认工具（★ 2.0 统一入口）───
    Builder defaultTools(Object... tools);
    @Deprecated Builder defaultToolCallbacks(ToolCallback...);   // 旧API
    @Deprecated Builder defaultToolCallbacks(List<ToolCallback>);
    @Deprecated Builder defaultToolCallbacks(ToolCallbackProvider...);
    // ─── 默认工具上下文 ───
    Builder defaultToolContext(Map<String, Object> toolContext);
    // ─── 终结与克隆 ───
    Builder clone();          // 克隆当前 Builder 配置
    ChatClient build();       // ★ 终结方法：产出 ChatClient 实例
}
```

**Builder 和 ChatClientRequestSpec 的区别**（很多人搞混）：

| | Builder（建造者） | ChatClientRequestSpec（请求规范） |
|--|-------------------|----------------------------------|
| **何时使用** | 创建 ChatClient 实例时 | 每次 `.prompt()` 发起请求时 |
| **配置作用域** | 所有后续请求共享 | 仅当前这一次请求 |
| **方法前缀** | `defaultXxx()` | `xxx()` |
| **覆盖关系** | RequestSpec 可以覆盖 Builder 的默认值 | 优先级更高 |

举例：

```java
// Builder 设全局默认
ChatClient client = ChatClient.builder(model)
    .defaultSystem("你是助手")           // 所有请求都带这个 system prompt
    .defaultTools(globalTools)           // 所有请求都能用这些工具
    .build();

// 单次请求可以覆盖/追加
client.prompt()
    .system("现在切换成翻译模式")         // 覆盖默认的 system prompt
    .tools(thisRequestOnlyTool)           // 这次额外加的工具
    .call()
    .content();
```

---

## 五、DefaultChatClient —— 唯一的实现类

`DefaultChatClient` 是 `ChatClient` 接口的**唯一实现类**（包可见，不对外暴露构造函数）。它的核心职责是把所有接口定义的 fluent API 变成真正的运行逻辑。

### 5.1 关键字段

```java
public class DefaultChatClient implements ChatClient {
    private final DefaultChatClientRequestSpec defaultChatClientRequest;
    // ↑ 这是所有默认配置的"载体"
}
```

整个类的状态就**一个字段**——`defaultChatClientRequest`。所有 `prompt()` 调用都会基于这个默认配置**拷贝**一份再修改。

### 5.2 prompt() 的三种重载做了什么？

```java
@Override
public ChatClientRequestSpec prompt() {
    return new DefaultChatClientRequestSpec(this.defaultChatClientRequest);
    // 纯粹拷贝默认配置，返回一个新的请求规格
}

@Override
public ChatClientRequestSpec prompt(String content) {
    return prompt(new Prompt(content));
    // 包装成 Prompt 对象，再走通用逻辑
}

@Override
public ChatClientRequestSpec prompt(Prompt prompt) {
    var spec = new DefaultChatClientRequestSpec(this.defaultChatClientRequest);
    if (prompt.getInstructions() != null) spec.messages(prompt.getInstructions());
    if (prompt.getOptions() != null) spec.options(prompt.getOptions().mutate());
    return spec;
    // 把已有的 Prompt 拆解成 messages 和 options，灌进 spec
}
```

### 5.3 call() 和 stream() 到底干了什么？

当你在 fluent API 末端调用 `.call()` 时，实际发生的事情：

```
.call()
  ↓
1. buildAdvisorChain()           ← 组装 Advisor 链
  ├─ autoRegisterToolCallingAdvisor()  ← 自动注入 ToolCallingAdvisor（如果还没有的话）
  ├─ validateSingleToolAdvisor()       ← 校验最多只有一个 ToolAdvisor
  └─ 在链末尾加上 ChatModelCallAdvisor（同步）和 ChatModelStreamAdvisor（流式）
  ↓
2. new DefaultCallResponseSpec(request, chain, registry, convention)
  ↓
3. 你调用 .content() / .entity() / .chatResponse()
  ↓
4. doGetObservableChatClientResponse(request, chain)
  ├─ 创建 Observation（Micrometer 监控埋点）
  └─ advisorChain.nextCall(request)    ← ★ 核心：让 Advisor 链跑起来
     ├─ 各 Advisor 依次处理（如 ToolCallingAdvisor 处理工具循环）
     └─ 最后由 ChatModelCallAdvisor 调用 chatModel.call()
```

**stream() 类似**，但最后一步是 `advisorChain.nextStream(request)` → `ChatModelStreamAdvisor` 调用 `chatModel.stream()`，返回 `Flux<ChatClientResponse>`。

### 5.4 Advisor 链的自动组装（关键机制）

`buildAdvisorChain()` 是整个 ChatClient 最关键的私有方法之一：

```java
private BaseAdvisorChain buildAdvisorChain() {
    // 1. 如果没有禁用自动注册，且没有手动添加过 ToolAdvisor → 自动注入 ToolCallingAdvisor
    autoRegisterToolCallingAdvisor();

    // 2. 校验：链中最多只能有一个 ToolAdvisor
    validateSingleToolAdvisor();

    // 3. 构建链：[你配的 Advisors] + [ChatModelCallAdvisor] + [ChatModelStreamAdvisor]
    List<Advisor> chain = new ArrayList<>(this.advisors);
    chain.add(ChatModelCallAdvisor.builder().chatModel(this.chatModel).build());    // 同步终点
    chain.add(ChatModelStreamAdvisor.builder().chatModel(this.chatModel).build());  // 流式终点

    return DefaultAroundAdvisorChain.builder(observationRegistry)
        .observationConvention(advisorObservationConvention)
        .pushAll(chain)
        .build();
}
```

**这就是 2.0 的"工具调用自动注册"机制**：你不需要手动配 `ToolCallingAdvisor`，只要你调了 `.tools(...)` 或者在 Builder 里设了 `.defaultTools(...)`，ChatClient 会自动把它注入到 Advisor 链里。只有在以下情况才不会注入：
- 你显式禁用了（通过 advisor param 设 `TOOL_CALLING_ADVISOR_AUTO_REGISTER=false`）
- 你已经在链里手动加了某个 `ToolAdvisor` 子类

### 5.5 entity() 的结构化输出流程

当你调用 `.entity(Book.class)` 时：

```
.entity(Book.class)
  ↓
1. new BeanOutputConverter<>(Book.class)   ← 自动创建转换器（基于 Jackson 反序列化）
  ↓
2. doSingleWithBeanOutputConverter(converter)
  ├─ 把 outputFormat 写入 request context
  ├─ 把 jsonSchema 写入 request context（如果是 native 模式）
  ├─ advisorChain.nextCall(request)        ← 走 Advisor 链发请求
  └─ outputConverter.convert(responseText) ← 把 AI 返回的 JSON 转成 Book 对象
```

如果你用了 `entity(Book.class, spec -> spec.validateSchema())`：

```
resolveAdvisorChain(consumer, converter)
  ↓
1. consumer.accept(spec)  →  spec 记录下 enableNative / validated 标志
  ↓
2. if validated:
   创建 StructuredOutputValidationAdvisor
   → advisorChain.mutate().push(validationAdvisor).build()
   → 在原有链基础上追加了校验 Advisor
  ↓
3. 正常走 doSingleWithBeanOutputConverter（带校验链）
```

---

## 六、向外辐射一层 —— ChatClient 直接关联的类型

以下是 ChatClient **直接依赖/关联**的类型（只列一层，不往更深追）。按职责分组：

### 6.1 核心模型层（ChatClient "拿着"它们干活）

| 类型 | 关系 | 是什么 |
|------|------|--------|
| `ChatModel` | **必须依赖** | 底层 AI 模型接口（OpenAiChatModel/OllamaChatModel 等的实现）。ChatClient 本身不直接调用模型，而是通过 Advisor 链末尾的 `ChatModelCallAdvisor` / `ChatModelStreamAdvisor` 去调用。 |
| `ChatResponse` | **返回值** | 同步调用的完整响应（含 result/metadata/output/tokenUsage） |
| `ChatClientResponse` | **返回值** | ChatResponse 的包装，增加了 advisor 相关的 context 信息 |
| `Prompt` | **输入封装** | Spring AI 的"提示词"概念 = Instructions（消息列表）+ Options（模型参数） |
| `ChatOptions` | **配置** | 模型调用选项（temperature/topP/maxTokens 等） |

### 6.2 消息与内容

| 类型 | 关系 | 是什么 |
|------|------|--------|
| `Message` | **输入** | 消息接口（UserMessage/SystemMessage/AssistantMessage/ToolResponseMessage） |
| `Media` | **用户消息附件** | 多媒体数据封装（MimeType + 数据源） |
| `String` | **输出** | `.content()` 返回的纯文本 |

### 6.3 工具体系

| 类型 | 关系 | 是什么 |
|------|------|--------|
| `ToolCallback` | **注册** | 工具回调接口（AI 决定调哪个工具后，执行对应回调） |
| `ToolCallbackProvider` | **注册** | 工具回调提供者（懒解析，支持运行时动态决定有哪些工具） |
| `ToolCallingAdvisor` | **自动注册** | 工具调用顾问（处理 tool-call 循环的核心组件） |
| `@Tool` | **注解** | 标注在 POJO 方法上，ChatClient 自动扫描生成 ToolCallback |

### 6.4 Advisor 链

| 类型 | 关系 | 是什么 |
|------|------|--------|
| `Advisor` | **接口** | 顾问接口（所有 Advisor 的父接口） |
| `BaseAdvisorChain` | **运行时** | Advisor 链的容器（管理链的执行顺序、支持 call/stream 两条路径） |
| `ChatModelCallAdvisor` | **链尾（同步）** | 最后一个 call 链 Advisor，负责调用 `chatModel.call()` |
| `ChatModelStreamAdvisor` | **链尾（流式）** | 最后一个 stream 链 Advisor，负责调用 `chatModel.stream()` |
| `DefaultAroundAdvisorChain` | **实现类** | BaseAdvisorChain 的默认实现（环绕执行模式） |

### 6.5 结构化输出

| 类型 | 关系 | 是什么 |
|------|------|--------|
| `StructuredOutputConverter` | **接口** | 结构化输出转换器（定义如何把 AI 文本转成 Java 对象） |
| `BeanOutputConverter` | **实现类** | 基于 Jackson 的默认转换器（`entity(Class)` 内部自动用这个） |
| `ParameterizedTypeReference` | **辅助** | Spring 的泛型类型引用（解决 `List<T>` 泛型擦除问题） |
| `ResponseEntity<ChatResponse,T>` | **双结果容器** | 同时持有完整 ChatResponse 和反序列化后的实体对象 |
| `StructuredOutputValidationAdvisor` | **可选注入** | Schema 校验 Advisor（`validateSchema()` 时动态加入链中） |

### 6.6 观测与监控（Micrometer）

| 类型 | 关系 | 是什么 |
|------|------|--------|
| `ObservationRegistry` | **依赖** | Micrometer 观测注册表（收集调用指标/追踪 span） |
| `ChatClientObservationConvention` | **可选** | ChatClient 层面的观测约定（自定义 key 名称等） |
| `AdvisorObservationConvention` | **可选** | Advisor 链层面的观测约定 |
| `ChatClientObservationContext` | **运行时** | 一次 ChatClient 调用的观测上下文（记录 request/advisors/format/response） |

### 6.7 模板引擎

| 类型 | 关系 | 是什么 |
|------|------|--------|
| `TemplateRenderer` | **依赖** | 模板渲染器接口（支持 `{variable}` 占位符替换） |
| `StTemplateRenderer` | **默认实现** | Spring Template Engine 的 ST（StringTemplate）渲染器（默认值） |

---

## 七、完整类型关系一览（一层辐射）

```
                    ┌─────────────────────┐
                    │   <<interface>>      │
                    │    ChatClient        │ ★ 核心接口
                    │  (面向用户的主 API)    │
                    └──────────┬──────────┘
                               │ 实现
                    ┌──────────▼──────────┐
                    │    DefaultChatClient  │ ★ 唯一实现
                    │  (持有默认请求配置)    │
                    └──────────┬──────────┘
                               │ 持有
                    ┌──────────▼──────────┐
                    │DefaultChatClientReq-  │ ★ 请求规格（fluent API 总枢纽）
                    │  uestSpec             │
                    └──────────┬──────────┘
                               │
          ┌────────────────────┼────────────────────┐
          │                    │                      │
    ┌─────▼──────┐     ┌──────▼──────┐      ┌───────▼───────┐
    │<<interface>>│     │<<interface>>│      │ <<interface>> │
    │PromptUser-  │     │PromptSystem-│      │  AdvisorSpec  │
    │Spec         │     │Spec         │      │               │
    └─────┬──────┘     └──────┬──────┘      └───────┬───────┘
          │                   │                      │
    ┌─────▼──────┐     ┌──────▼──────┐      ┌───────▼───────┐
    │Default-     │     │Default-     │      │Default-      │
    │PromptUser-  │     │PromptSystem-│      │AdvisorSpec   │
    │Spec         │     │Spec         │      │              │
    └─────────────┘     └─────────────┘      └──────────────┘


          ┌────────────────────┼────────────────────┐
          │                    │                      │
    ┌─────▼────────┐   ┌──────▼────────┐    ┌───────▼───────┐
    │<<interface>> │   │<<interface>>  │    │<<interface>>  │
    │EntityParam-  │   │CallResponse-  │    │StreamResponse-│
    │Spec          │   │Spec           │    │Spec          │
    └──────┬───────┘   └──────┬────────┘    └──────────────┘
           │                   │
    ┌──────▼───────┐   ┌──────▼────────┐
    │Default-      │   │Default-       │
    │EntityParam-  │   │CallResponse-  │
    │Spec          │   │Spec           │
    └──────────────┘   └──────┬────────┘
                              │
        ┌─────────────────────┼──────────────────────┐
        │                     │                        │
  ┌─────▼──────┐      ┌──────▼──────┐         ┌──────▼──────┐
  │ChatModel   │      │BaseAdvisor- │         │Observation- │
  │(底层模型)   │      │Chain        │         │Registry     │
  └────────────┘      └──────┬──────┘         └─────────────┘
                              │
                    ┌─────────┼─────────┐
                    │                   │
              ┌─────▼──────┐    ┌──────▼──────┐
              │Advisor[]   │    │ChatModel-    │
              │(顾问链)     │    │CallAdvisor   │
              └────────────┘    │(链尾·同步)   │
                    ▲           └─────────────┘
                    │
              ┌─────┴──────┐
              │ToolCalling- │ (自动注册)
              │Advisor     │
              └────────────┘
```

---

## 八、快速速查卡

### 最常用的 5 个调用模式

```java
// 1. 最简单——只要文本回复
String reply = chatClient.prompt().user("你好").call().content();

// 2. 带系统提示词
String reply = chatClient.prompt()
    .system("你是Java专家")
    .user("解释什么是Spring")
    .call().content();

// 3. 流式输出
Flux<String> flux = chatClient.prompt()
    .user("讲个故事")
    .stream().content();

// 4. 结构化输出（自动转 Java 对象）
Book book = chatClient.prompt()
    .user("推荐一本Java书")
    .call().entity(Book.class);

// 5. 带工具调用
String reply = chatClient.prompt()
    .user("北京今天天气怎么样")
    .tools(new WeatherTool())
    .call().content();
```

### 内部接口速查

| 接口 | 何时出现 | 能干什么 |
|------|---------|---------|
| `ChatClientRequestSpec` | `.prompt()` 返回 | 配置一切：advisors/messages/tools/system/user/options → 终结于 `call()` / `stream()` |
| `PromptUserSpec` | `.user(Consumer<>)` 回调 | 用户消息高级配置：文字/模板参数/多媒体/元数据 |
| `PromptSystemSpec` | `.system(Consumer<>)` 回调 | 系统提示词高级配置：文字/模板参数/元数据（无 media） |
| `AdvisorSpec` | `.advisors(Consumer<>)` 回调 | 挂 Advisor + 传参 |
| `EntityParamSpec` | `.entity(type, Consumer<>)` 回调 | 两个开关：原生结构化输出 + Schema 校验重试 |
| `CallResponseSpec` | `.call()` 返回 | 取同步结果：content/entity/chatResponse/responseEntity |
| `StreamResponseSpec` | `.stream()` 返回 | 取流式结果：content/chatResponse/chatClientResponse |
| `Builder` | `.builder()` / `.mutate()` 返回 | 设默认值 → 终结于 `.build()` |

---

*文档完。下一步：基于本文档生成聚焦 ChatClient 的交互式二维画布 UML 类图（见 `ChatClient类图.html`）。*
