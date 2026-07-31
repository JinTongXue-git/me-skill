# Spring AI 2.0.0 GA 核心 API 类图支撑文档

> **文档用途**：本文档为后续在二维交互式画布上绘制 Spring AI 2.0.0 GA 核心 API 的 **UML 类图** 提供结构化支撑材料。文档按模块拆解核心接口 / 抽象类 / 实现类、关键方法签名、以及类型间关系（泛化 / 实现 / 关联 / 依赖 / 组合），并在每节末尾给出可直接拼装的 **Mermaid `classDiagram`** 片段。绘制主线建议为：
> 应用层 `ChatClient` → `Advisors` 链（含 `ToolCallingAdvisor` / `QuestionAnswerAdvisor` / `ChatMemory`）→ 核心抽象层 `ChatModel` / `EmbeddingModel` / `ImageModel` → `VectorStoreRetriever` / `VectorStore` → `MCP` → `Tool` / `Document`。
>
> **依据版本**：Spring AI **2.0.0 GA**（发布于 2026-06-12）。
> **基准 URL**：https://docs.spring.io/spring-ai/reference/ （2.0 版本文档根，请勿参考 1.x 内容）。
>
> **写作约定**：类名、方法名、注解名一律保留英文原文；说明文字使用中文。所有内容严格基于上述 2.0 官网真实页面提取；官网未明确给出的类名标注为「（官网未明确列出）」。

---

## 0. 2.0 与 1.x 关键架构差异（绘制类图前必读）

以下差异直接决定类图的「分层」与「依赖方向」，绘制时务必体现：

1. **API 分层解耦（最重要）**
   - `ChatClient` 是**面向用户的主要 API**（fluent 风格，类似 `WebClient` / `RestClient`）。
   - `ChatModel` 是**底层构建块**（portable 模型抽象），`ChatClient` 内部持有一个 `ChatModel`。
   - 2.0 将接口按职责拆分：**`ChatClient`（用户侧）/ `EmbeddingModel`（嵌入，注：2.0 官网页呈现 `EmbeddingModel` 而非独立 `EmbeddingClient`，见第 6 节说明）/ `VectorStoreRetriever`（只读检索）/ `VectorStore`（继承检索能力 + 文档写入）**。

2. **工具调用提升为 Advisor 链一等公民**
   - `ToolCallingAdvisor` 由 `ChatClient` **自动注册**（除非显式关闭），实现完整的 tool-call round-trip。
   - 旧的「各 ChatModel 私有 tool loop」已在 1.x→2.0 演进中移除（2.0 全部走 Advisor 链）。
   - **工具循环、结构化输出重试循环、评估循环共用同一 Advisor 机制**，靠 `Advisor.getOrder()` 排序组合（责任链 + 栈式回退）。

3. **工具定义方式革新**
   - 声明式：`@Tool` 注解 + `ToolCallback`（方法工具由 `MethodToolCallback` 实现）。
   - 函数式：`FunctionToolCallback.builder(name, function)`（取代旧的 `FunctionCallback`；旧的 `FunctionToolCallback` 在 2.0 仍保留用于 Function 风格）。
   - 旧 `FunctionToolCallback` / `FunctionCallback` 的 `@Tool` 之前形态被取代。

4. **Options 不可变 + builder 构建**
   - `ChatOptions` / `EmbeddingOptions` / `ImageOptions` 等均为 **不可变**，通过 `mutate()` / `builder()` 构造增量配置。
   - 配置属性文件中移除 `.options` 段（改用 `ChatClient.Builder` 与请求级 `options(ChatOptions.Builder)`）。

5. **全代码库 JSpecify 空安全注解**：所有核心 API 的方法签名标注 `@Nullable` / `@NonNull`（类图中可统一标注「（JSpecify 空安全）」，本文不逐方法展开）。

> **关于 `AdvisedRequest` / `AdvisedResponse` 的命名澄清**：1.0 阶段曾用 `AdvisedRequest` / `AdvisedResponse`，在 1.0.0 已分别重命名为 **`ChatClientRequest`** / **`ChatClientResponse`**。2.0 官方 Advisors 页代码块明确使用 `ChatClientRequest` / `ChatClientResponse`，本文类图一律采用 2.0 真实命名。

---

## 1. 概念与总体分层架构（concepts.html）

### 1.1 核心概念与对应类型
- **AI Model 类型**：Chat（语言）、Embedding（文本→向量）、Image（文本→图像）、Audio（转写 / 语音）。
- **Prompt / Prompt Templates**：基于 StringTemplate；占位符填充用 `java.util.Map`。
- **Embeddings**：文本 / 图像 / 视频的数值向量表示。
- **Tokens**：模型 I/O 基本单位。
- **Structured Output**：模型原生输出为 `String`，需 `StructuredOutputConverter` 转换。
- **RAG（检索增强生成）**：批量 ETL 管道写入向量库，检索时将相似文档块注入 prompt；2.0 由 `QuestionAnswerAdvisor` / `RetrievalAugmentationAdvisor` 承载。
- **Tool Calling**：以 `@Tool` 注册服务，连接 LLM 与外部 API。
- **Evaluating AI responses**：`Evaluator` API（如 `RelevancyEvaluator`）。

### 1.2 分层关系（文字描述 → 类图主线）
- **应用层**：`ChatClient`（用户入口）。
- **编排层**：`Advisor` 链（`ToolCallingAdvisor`、`QuestionAnswerAdvisor`、`MessageChatMemoryAdvisor`、`ChatMemory`）。
- **模型抽象层**：`ChatModel` / `StreamingChatModel`、`EmbeddingModel`、`ImageModel`。
- **检索 / 存储层**：`VectorStoreRetriever` → `VectorStore`（同时实现 `DocumentWriter`）。
- **集成层**：`MCP`（`McpClient` / `McpServer`）、`Tool` / `ToolCallback`。
- **ETL / 文档层**：`Document`、`DocumentReader`、`DocumentTransformer` / `TextSplitter`、`DocumentWriter`。

### 1.3 Mermaid（总体分层骨架，可后续与各模块图拼装）
```mermaid
classDiagram
    class ChatClient
    class Advisor
    class ChatModel
    class EmbeddingModel
    class ImageModel
    class VectorStoreRetriever
    class VectorStore
    class DocumentWriter
    class Document
    class McpClient
    class ToolCallback

    ChatClient --> ChatModel : 持有(底层构建块)
    ChatClient --> "1..*" Advisor : 编排链
    ChatClient --> EmbeddingModel : 引用(ETL/RAG)
    VectorStore ..|> VectorStoreRetriever : 继承(只读检索)
    VectorStore ..|> DocumentWriter : 实现(文档写入)
    VectorStore --> Document : 存储
    Advisor --> ToolCallback : 工具调用
    ChatClient --> McpClient : MCP 集成
```

---

## 2. ChatClient API（api/chatclient.html）

### 2.1 核心接口 / 类
- **`ChatClient`**：面向用户的 fluent API 客户端，支持同步 `call()` 与流式 `stream()`。
- **`ChatClient.Builder`**：创建 `ChatClient` 的构建器；Spring Boot 为任意 `ChatModel` 提供原型 `Builder` bean。方法：`builder(ChatModel)`、`create(ChatModel)`、`defaultTools(...)`、`defaultAdvisors(...)`、`defaultOptions(...)`、`build()`。
- **`Prompt`**：输入结构，封装 `List<Message>` 与 `ChatOptions`（定义于 `api/prompt.html`）。
- **`ChatResponse` / `ChatClientResponse`**：`ChatResponse` 为模型返回富结构；`ChatClientResponse` 额外携带 ChatClient 执行上下文（如 RAG 检索文档）。
- **嵌套 Spec（文档实际命名）**：`UserSpec`（`user(Consumer<UserSpec>)`）、`PromptSystemSpec`（`system(Consumer<PromptSystemSpec>)`）、`AdvisorSpec`、`EntityParamSpec`。`call()` 返回响应规范（含 `content()`、`chatResponse()`、`chatClientResponse()`、`entity(...)`），`stream()` 返回流式响应规范。
- **`TemplateRenderer` / `StTemplateRenderer` / `NoOpTemplateRenderer`**：模板渲染器，默认基于 StringTemplate 的 `StTemplateRenderer`。
- **`ChatMemory` / `MessageWindowChatMemory`**：对话记忆接口与默认实现（默认窗口 20 条，超窗淘汰旧消息但保留 system 消息），依赖 `ChatMemoryRepository`（`InMemoryChatMemoryRepository`、`JdbcChatMemoryRepository` 等）。
- **`DefaultChatClient`**：文档在 `MemoryAdvisor` 章节明确提到其用它来检测下游 memory advisor 的自动注册逻辑（官网未给出完整源码结构）。
- **标记接口**：`MemoryAdvisor`（被 `BaseChatMemoryAdvisor` 扩展）、`ToolAdvisor`（抑制 `ToolCallingAdvisor` 重复自动注册）。
- **`ChatClientRequest` / `ChatClientResponse`**：Advisor 链在 2.0 中流转的请求 / 响应类型（即 1.0 的 `AdvisedRequest` / `AdvisedResponse` 重命名）。

### 2.2 关键方法签名（fluent API）
```java
// 入口与提示构建
ChatClient.Builder builder(ChatModel chatModel);
ChatClient create(ChatModel chatModel);

ChatClientRequestSpec prompt();                       // 无参
ChatClientRequestSpec prompt(Prompt prompt);
ChatClientRequestSpec prompt(String content);
ChatClientRequestSpec user(String text);
ChatClientRequestSpec user(Resource text);
ChatClientRequestSpec user(Consumer<UserSpec> userSpecConsumer);
ChatClientRequestSpec system(String text);
ChatClientRequestSpec system(Consumer<PromptSystemSpec> systemSpecConsumer);
ChatClientRequestSpec messages(Message... messages);
ChatClientRequestSpec messages(List<Message> messages);
ChatClientRequestSpec options(ChatOptions.Builder optionsCustomizer);  // 不可变 options 增量
ChatClientRequestSpec tools(Object... tools);          // @Tool POJO / ToolCallback / ToolCallbackProvider
ChatClientRequestSpec toolContext(Map<String,Object> toolContext);
ChatClientRequestSpec advisors(Advisor... advisor);
ChatClientRequestSpec advisors(Consumer<AdvisorSpec> advisorSpecConsumer);
ChatClientRequestSpec templateRenderer(TemplateRenderer templateRenderer);

// 响应触发
CallResponseSpec   call();   // content() / chatResponse() / chatClientResponse()
                              //   / entity(Class) / entity(ParameterizedTypeReference)
                              //   / entity(StructuredOutputConverter)
StreamResponseSpec stream(); // content():Flux<String> / chatResponse():Flux<ChatResponse>
```

### 2.3 类型间关系
- `ChatClient` **持有** `ChatModel`（通过 `ChatClient.Builder` 注入；`OpenAiChatModel` / `AnthropicChatModel` 等均可传入）。
- `ChatClient` **关联** `Advisor` 链（`ToolCallingAdvisor` 默认自动注册）。
- `ChatMemory` 通过 `Advisor`（如 `MessageChatMemoryAdvisor`）接入 `ChatClient`，**并非** `ChatClient` 上的 `chatMemory()` 直接方法。
- `ChatClientResponse` 是 `ChatClient` 执行上下文载体；`ChatClientRequest` 在 Advisor 链中流转。

### 2.4 代表性实现类
`DefaultChatClient`（默认实现）、（官网未明确列出其余内部实现类名）；用户侧常用 `MessageWindowChatMemory`、`InMemoryChatMemoryRepository`、`StTemplateRenderer`。

### 2.5 Mermaid（ChatClient 模块）
```mermaid
classDiagram
    class ChatClient {
        +Builder builder(ChatModel)
        +ChatClient create(ChatModel)
    }
    class Builder {
        +ChatClient build()
        +Builder defaultTools(Object...)
        +Builder defaultAdvisors(Advisor...)
        +Builder defaultOptions(ChatOptions.Builder)
    }
    class ChatModel
    class Prompt
    class ChatResponse
    class ChatClientResponse
    class ChatClientRequest
    class ChatMemory
    class MessageWindowChatMemory
    class Advisor

    ChatClient --> Builder : 构建
    ChatClient --> ChatModel : 持有
    ChatClient --> "1..*" Advisor : 编排
    ChatClient --> ChatClientResponse : 产生
    ChatClient --> ChatClientRequest : 链内流转
    ChatClient --> Prompt : 输入
    ChatClient --> ChatResponse : 输出
    MessageWindowChatMemory ..|> ChatMemory
    ChatClient --> ChatMemory : 经 Advisor 接入
```

---

## 3. Chat Model（api/chatmodel.html）

### 3.1 核心接口 / 类（注意 2.0 定位变化）
- **`ChatModel`**：底层模型抽象，portable 接口；2.0 中作为 `ChatClient` 的底层构建块（用户通常不直接调用，而经由 `ChatClient`）。
  ```java
  public interface ChatModel extends Model<Prompt, ChatResponse>, StreamingChatModel {
      default String call(String message) {...}
      @Override ChatResponse call(Prompt prompt);
  }
  ```
- **`StreamingChatModel`**：流式变体。
  ```java
  public interface StreamingChatModel extends StreamingModel<Prompt, ChatResponse> {
      default Flux<String> stream(String message) {...}
      @Override Flux<ChatResponse> stream(Prompt prompt);
  }
  ```
- **`Prompt`**：`ModelRequest<List<Message>>`，封装 `List<Message>` 与 `ChatOptions modelOptions`；方法 `getOptions()`、`getInstructions()`。
- **`Message` / `Content`**：`Content`（`getText()`、`getMetadata()`）；`Message extends Content` 增加 `getMessageType()`；多模态消息实现 `MediaContent`（`getMedia()`）。实现：`UserMessage`、`SystemMessage`、`AssistantMessage`、`ToolResponseMessage` 等。
- **`ChatResponse`**：`ModelResponse<Generation>`，持有 `ChatResponseMetadata` 与 `List<Generation>`。
- **`Generation`**：`ModelResult<AssistantMessage>`，持有 `AssistantMessage` 与 `ChatGenerationMetadata`。
- **`ChatOptions`**：`extends ModelOptions`，**不可变**，提供 `getModel()`、`getTemperature()`、`getMaxTokens()` 等 portable 选项及 `Builder<?> mutate()`。

### 3.2 关键方法签名
```java
ChatResponse call(Prompt prompt);          // ChatModel
Flux<ChatResponse> stream(Prompt prompt);  // StreamingChatModel
ChatOptions.Builder mutate();              // 不可变 options 增量
```

### 3.3 类型间关系
- `ChatModel` **继承** `Model<Prompt, ChatResponse>` 与 `StreamingChatModel`。
- `ChatModel` **依赖** `Prompt`（输入）并产生 `ChatResponse`（输出）。
- `ChatResponse` **聚合** `Generation`，`Generation` 持有 `AssistantMessage`。
- `Prompt` **聚合** `Message`；`ChatOptions` 作为 `Prompt` 的可选项。
- `OpenAiChatModel` / `OllamaChatModel` / `AnthropicChatModel` / `MistralAiChatModel` **实现** `ChatModel`（同时实现 `StreamingChatModel`）。

### 3.4 代表性实现类
`OpenAiChatModel`、`OllamaChatModel`、`AnthropicChatModel`、`MistralAiChatModel`、`Amazon Bedrock Chat`（BedrockChatModel，官网链接 `api/bedrock.html`）。

### 3.5 Mermaid（ChatModel 模块）
```mermaid
classDiagram
    class Model~I,O~
    class StreamingModel~I,O~
    class ChatModel {
        +ChatResponse call(Prompt)
        +String call(String)
    }
    class StreamingChatModel {
        +Flux~ChatResponse~ stream(Prompt)
    }
    class Prompt {
        +List~Message~ getInstructions()
        +ChatOptions getOptions()
    }
    class ChatResponse {
        +List~Generation~ getResults()
    }
    class Generation
    class Message
    class AssistantMessage
    class ChatOptions {
        +Builder mutate()
    }
    class OpenAiChatModel
    class OllamaChatModel

    ChatModel --|> Model : 继承
    ChatModel --|> StreamingChatModel : 继承
    StreamingChatModel --|> StreamingModel : 继承
    ChatModel ..> Prompt : 输入
    ChatModel ..> ChatResponse : 输出
    ChatResponse --> Generation
    Generation --> AssistantMessage
    Prompt --> Message
    Prompt --> ChatOptions
    OpenAiChatModel ..|> ChatModel
    OllamaChatModel ..|> ChatModel
```

---

## 4. Advisors API（api/advisors.html）

### 4.1 核心接口 / 类（2.0 真实命名）
- **`Advisor`**：基接口，继承 `Ordered`（`getName()` 来自 `Advisor`，`getOrder()` 来自 `Ordered`）。
  ```java
  public interface Advisor extends Ordered {
      String getName();
  }
  public interface Ordered {
      int HIGHEST_PRECEDENCE = Integer.MIN_VALUE;
      int LOWEST_PRECEDENCE  = Integer.MAX_VALUE;
      int getOrder();
  }
  ```
- **`CallAdvisor`**（同步）：`ChatClientResponse adviseCall(ChatClientRequest request, CallAdvisorChain chain);`
- **`StreamAdvisor`**（流式）：`Flux<ChatClientResponse> adviseStream(ChatClientRequest request, StreamAdvisorChain chain);`
- **`CallAdvisorChain`**：`ChatClientResponse nextCall(ChatClientRequest request)`、`List<CallAdvisor> getCallAdvisors()`。
- **`StreamAdvisorChain`**：`Flux<ChatClientResponse> nextStream(ChatClientRequest request)`、`List<StreamAdvisor> getStreamAdvisors()`。
- **`ChatClientRequest` / `ChatClientResponse`**：Advisor 链流转的请求 / 响应（2.0 重命名自 `AdvisedRequest` / `AdvisedResponse`）；其 context map 为**不可变**，需用 `updateContext(...)` 生成新 map。
- **标记接口**：`ToolAdvisor`（被 `ToolCallingAdvisor` 实现，防止重复自动注册）、`MemoryAdvisor`（被 `BaseChatMemoryAdvisor` 扩展）。

### 4.2 关键方法签名
```java
// Advisor
String getName();
int getOrder();                       // 来自 Ordered

// CallAdvisor
ChatClientResponse adviseCall(ChatClientRequest request, CallAdvisorChain chain);

// StreamAdvisor
Flux<ChatClientResponse> adviseStream(ChatClientRequest request, StreamAdvisorChain chain);

// Chain 推进
ChatClientResponse nextCall(ChatClientRequest request);        // CallAdvisorChain
Flux<ChatClientResponse> nextStream(ChatClientRequest request);// StreamAdvisorChain
```

### 4.3 循环 / 重入机制（2.0 核心架构点）
- **排序**：`getOrder()` 决定执行顺序；责任链 + 栈式回退——第一个处理请求的 advisor 最后处理响应。`HIGHEST_PRECEDENCE` 最先处理请求 / 最后处理响应；同 order 不保证顺序。
- **循环 / 重入**：工具循环、结构化输出重试循环、评估循环**共用同一 Advisor 机制**，靠 `nextCall()` / `nextStream()` 推进链、由链末框架 advisor 发往 LLM、响应沿链回退；`ToolCallingAdvisor` 通过迭代「调用工具→回传结果」直到模型不再请求工具，实现 tool-call round-trip。
- **状态共享**：`ChatClientRequest` / `ChatClientResponse` 的不可变 context map（用 `updateContext` 更新）在 advisor 间共享。

### 4.4 内置 Advisor 代表性清单
- `ToolCallingAdvisor`：由 `ChatClient` **始终自动注册**（除非 `spring.ai.chat.client.tool-calling.enabled=false` 或 `AdvisorParams.toolCallingAdvisorAutoRegister(false)` 关闭）；实现 `ToolAdvisor` 标记接口；builder 配 `toolCallingManager`、`advisorOrder(BaseAdvisor.HIGHEST_PRECEDENCE + 300)`、`conversationHistoryEnabled`。
- `QuestionAnswerAdvisor`：Naive RAG。
- `RetrievalAugmentationAdvisor`：模块化 RAG（含 `VectorStoreDocumentRetriever`）。
- `MessageChatMemoryAdvisor` / `VectorStoreChatMemoryAdvisor`：记忆。
- `ReReadingAdvisor`：RE2 重读推理。
- `SafeGuardAdvisor`：内容安全。
- `SimpleLoggerAdvisor`：示例自定义（实现 `CallAdvisor, StreamAdvisor`）。

### 4.5 类型间关系
- `CallAdvisor` / `StreamAdvisor` **继承** `Advisor`。
- `CallAdvisorChain` / `StreamAdvisorChain` **继承** `AdvisorChain`。
- `ToolCallingAdvisor` **实现** `ToolAdvisor`（标记接口），并作为内置 `Advisor` 参与 call/stream 链。
- `QuestionAnswerAdvisor` / `MessageChatMemoryAdvisor` 等为 `Advisor` 实现（多数继承 `BaseAdvisor`，`BaseAdvisor` 官网在示例中引用但未给出完整定义）。
- `ChatClient` **持有并自动注册** `ToolCallingAdvisor` 到 Advisor 链。

### 4.6 Mermaid（Advisors 模块）
```mermaid
classDiagram
    class Ordered {
        +int getOrder()
    }
    class Advisor {
        +String getName()
    }
    class CallAdvisor {
        +ChatClientResponse adviseCall(ChatClientRequest, CallAdvisorChain)
    }
    class StreamAdvisor {
        +Flux~ChatClientResponse~ adviseStream(ChatClientRequest, StreamAdvisorChain)
    }
    class AdvisorChain
    class CallAdvisorChain {
        +ChatClientResponse nextCall(ChatClientRequest)
    }
    class StreamAdvisorChain {
        +Flux~ChatClientResponse~ nextStream(ChatClientRequest)
    }
    class ToolAdvisor
    class ToolCallingAdvisor
    class QuestionAnswerAdvisor
    class MessageChatMemoryAdvisor
    class ChatClientRequest
    class ChatClientResponse

    Advisor --|> Ordered
    CallAdvisor --|> Advisor
    StreamAdvisor --|> Advisor
    CallAdvisorChain --|> AdvisorChain
    StreamAdvisorChain --|> AdvisorChain
    ToolCallingAdvisor ..|> ToolAdvisor : 标记接口
    ToolCallingAdvisor ..|> CallAdvisor
    ToolCallingAdvisor ..|> StreamAdvisor
    QuestionAnswerAdvisor ..|> Advisor
    MessageChatMemoryAdvisor ..|> Advisor
    CallAdvisor ..> ChatClientRequest : 处理
    CallAdvisor ..> ChatClientResponse : 产生
```

---

## 5. Tools / Function Calling（api/tools.html）

### 5.1 核心接口 / 注解 / 类
- **`@Tool`**（包 `org.springframework.ai.tool.annotation.Tool`）：声明式将方法变为工具；属性 `name`、`description`、`returnDirect`、`resultConverter`。参数注解 `@ToolParam`（`description`、`required`）；亦支持 `@Schema`、`@JsonProperty`、`@Nullable`。
- **`ToolCallback`**：工具回调用接口。
  ```java
  public interface ToolCallback {
      ToolDefinition getToolDefinition();   // 含 name/description/inputSchema
      ToolMetadata getToolMetadata();
      String call(String toolInput);
      String call(String toolInput, ToolContext toolContext);
  }
  ```
- **`ToolDefinition`**：`name()`、`description()`、`inputSchema()`（输入类型 JSON Schema）。
- **`ToolMetadata`**：含 `returnDirect` 等元数据。
- **`ToolContext`**：向工具传递用户上下文（不发给模型）；工具方法可声明 `ToolContext` 形参获取 `getContext()`。
- **`MethodToolCallback`**：方法工具实现（由 `@Tool` 方法生成）。
- **`FunctionToolCallback`**：函数工具实现；`FunctionToolCallback.builder(name, function)` 支持 `Function` / `Supplier` / `Consumer` / `BiFunction`。
- **`ToolCallbacks.from(...)`**：从 `@Tool` 对象批量生成 `ToolCallback[]`。
- **`ToolCallingManager`**：实际执行工具调用（被 `ToolCallingAdvisor` 持有）。
- **`ToolCallbackResolver` / `ToolCallbackProvider`**：解析 / 提供工具回调。
- **`ToolCallingChatOptions`**：`ChatModel` 调用时的工具选项（`builder().toolContext(...)`）。

### 5.2 关键方法签名
```java
String call(String toolInput);                         // ToolCallback
String call(String toolInput, ToolContext toolContext);// ToolCallback
String name();  String description();  String inputSchema();  // ToolDefinition

// ChatClient 注入工具
ChatClientRequestSpec tools(Object... tools);          // @Tool POJO / ToolCallback / Provider
ChatClientRequestSpec toolContext(Map<String,Object> toolContext);

// 函数风格
ToolCallback callback = FunctionToolCallback.builder("name", function)
        .description("...").inputType(MyRequest.class).build();
```

### 5.3 类型间关系
- `@Tool` 方法 → 经 `ToolCallbacks.from()` 生成 `MethodToolCallback`（实现 `ToolCallback`）。
- `FunctionToolCallback` **实现** `ToolCallback`。
- `ToolCallingAdvisor` **持有** `ToolCallingManager`；`ToolCallingManager` 调用 `ToolCallback.call(...)`。
- `ChatClient.tools(...)` 将 `ToolCallback` 注入链，`ToolCallingAdvisor` 自动编排 tool-call 循环。
- `ToolCallingAdvisor` **实现** `ToolAdvisor`（防止重复注册）。

### 5.4 代表性实现类
`MethodToolCallback`、`FunctionToolCallback`、`ToolCallingAdvisor`、`ToolSearchToolCallingAdvisor`、`ToolCallingManager`、`ToolCallbacks`。

### 5.5 Mermaid（Tools 模块）
```mermaid
classDiagram
    class ToolCallback {
        +ToolDefinition getToolDefinition()
        +String call(String)
        +String call(String, ToolContext)
    }
    class ToolDefinition {
        +String name()
        +String description()
        +String inputSchema()
    }
    class ToolMetadata
    class ToolContext
    class MethodToolCallback
    class FunctionToolCallback
    class ToolCallingManager
    class ToolCallingAdvisor
    class ToolAdvisor

    MethodToolCallback ..|> ToolCallback
    FunctionToolCallback ..|> ToolCallback
    ToolCallback --> ToolDefinition
    ToolCallback --> ToolMetadata
    ToolCallingAdvisor ..|> ToolAdvisor
    ToolCallingAdvisor --> ToolCallingManager : 持有
    ToolCallingManager --> ToolCallback : 执行 call()
```

---

## 6. Embedding（api/embeddings.html）

> **重要校正**：用户背景中提到的「`EmbeddingClient`」在 2.0 官网 embeddings 页**呈现为 `EmbeddingModel` 接口**（并非独立的 `EmbeddingClient`）。本文以官网真实命名为准。若后续确认 Spring AI 2.0 另有 `EmbeddingClient` 用户侧 API，请以官方为准补充。

### 6.1 核心接口 / 类
- **`EmbeddingModel`**：
  ```java
  public interface EmbeddingModel extends Model<EmbeddingRequest, EmbeddingResponse> {
      @Override EmbeddingResponse call(EmbeddingRequest request);
      float[] embed(Document document);
      default String getEmbeddingContent(Document document) { return document.getText(); }
      default float[] embed(String text) {...}
      default List<float[]> embed(List<String> texts) {...}
      default EmbeddingResponse embedForResponse(List<String> texts) {...}
      default int dimensions() {...}
  }
  ```
- **`EmbeddingRequest`**：`ModelRequest<List<String>>`，含 `inputs` 与 `EmbeddingOptions options`。
- **`EmbeddingResponse`**：`ModelResponse<Embedding>`，含 `List<Embedding>` 与 `EmbeddingResponseMetadata`。
- **`Embedding`**：`ModelResult<float[]>`，含 `embedding`、`index`、`EmbeddingResultMetadata`。
- **`EmbeddingOptions`**：嵌入模型可选项（不可变，提供 `EMPTY` 常量）。

### 6.2 关键方法签名
```java
EmbeddingResponse call(EmbeddingRequest request);
float[] embed(Document document);
float[] embed(String text);
List<float[]> embed(List<String> texts);
int dimensions();
```

### 6.3 类型间关系
- `EmbeddingModel` **继承** `Model<EmbeddingRequest, EmbeddingResponse>`。
- `EmbeddingModel` **依赖** `Document`（ETL 中 `VectorStore` 写入前由 `EmbeddingModel` 把 `Document` 文本转为向量）。
- `EmbeddingRequest` / `EmbeddingResponse` 是 `ModelRequest` / `ModelResponse` 特化。
- 实现：`OpenAiEmbeddingModel`、`OllamaEmbeddingModel`、`TransformersEmbeddingModel`、`PostgresMLEmbeddingModel`、`BedrockCohereEmbeddingModel`、`BedrockTitanEmbeddingModel`、`VertexAiEmbeddingModel`、`MistralAiEmbeddingModel` 等。

### 6.4 代表性实现类
`OpenAiEmbeddingModel`、`OllamaEmbeddingModel`、`TransformersEmbeddingModel`(ONNX)、`BedrockTitanEmbeddingModel`、`MistralAiEmbeddingModel`。

### 6.5 Mermaid（Embedding 模块）
```mermaid
classDiagram
    class Model~I,O~
    class EmbeddingModel {
        +EmbeddingResponse call(EmbeddingRequest)
        +float[] embed(Document)
        +float[] embed(String)
        +int dimensions()
    }
    class EmbeddingRequest
    class EmbeddingResponse
    class Embedding
    class Document
    class OpenAiEmbeddingModel

    EmbeddingModel --|> Model : 继承
    EmbeddingModel ..> EmbeddingRequest : 输入
    EmbeddingModel ..> EmbeddingResponse : 输出
    EmbeddingResponse --> Embedding
    EmbeddingModel ..> Document : 嵌入文本
    OpenAiEmbeddingModel ..|> EmbeddingModel
```

---

## 7. Image Model（api/imageclient.html）

> 注：2.0 官网该页标题为 “Image Model API”，核心接口为 `ImageModel`（functional interface），用户侧 fluent `ImageClient` 在文档中未作为独立大类展开（用户主要通过 `ImageModel.call(ImagePrompt)` 使用）。

### 7.1 核心接口 / 类
- **`ImageModel`**（@FunctionalInterface）：`extends Model<ImagePrompt, ImageResponse>`，唯一方法 `ImageResponse call(ImagePrompt request);`
- **`ImagePrompt`**：`ModelRequest<List<ImageMessage>>`，含 `List<ImageMessage>` 与 `ImageOptions imageModelOptions`。
- **`ImageMessage`**：`text` 与 `weight`（影响生成权重，可正可负）。
- **`ImageOptions`**：`extends ModelOptions`，`getN()`、`getModel()`、`getWidth()`、`getHeight()`、`getResponseFormat()`（不可变）。
- **`ImageResponse`**：`ModelResponse<ImageGeneration>`，含 `ImageResponseMetadata` 与 `List<ImageGeneration>`。
- **`ImageGeneration`**：`ModelResult<Image>`，含 `Image` 与 `ImageGenerationMetadata`。

### 7.2 关键方法签名
```java
ImageResponse call(ImagePrompt request);   // ImageModel
```

### 7.3 类型间关系
- `ImageModel` **继承** `Model<ImagePrompt, ImageResponse>`。
- `ImagePrompt` **聚合** `ImageMessage` 与 `ImageOptions`。
- `ImageResponse` **聚合** `ImageGeneration` → `Image`。
- 实现：`OpenAiImageModel`、`StabilityAiImageModel`。

### 7.4 代表性实现类
`OpenAiImageModel`、`StabilityAiImageModel`。

### 7.5 Mermaid（Image 模块）
```mermaid
classDiagram
    class Model~I,O~
    class ImageModel {
        +ImageResponse call(ImagePrompt)
    }
    class ImagePrompt
    class ImageMessage
    class ImageOptions
    class ImageResponse
    class ImageGeneration
    class Image
    class OpenAiImageModel

    ImageModel --|> Model : 继承
    ImageModel ..> ImagePrompt : 输入
    ImageModel ..> ImageResponse : 输出
    ImagePrompt --> ImageMessage
    ImagePrompt --> ImageOptions
    ImageResponse --> ImageGeneration
    ImageGeneration --> Image
    OpenAiImageModel ..|> ImageModel
```

---

## 8. Vector Store（api/vectordbs.html）

> **2.0 拆分要点（必现）**：`VectorStoreRetriever`（只读检索）与 `VectorStore`（继承检索能力 + 文档写入）已拆分；`VectorStore` 同时实现 `DocumentWriter`。

### 8.1 核心接口 / 类
- **`VectorStoreRetriever`**（@FunctionalInterface，只读）：
  ```java
  List<Document> similaritySearch(SearchRequest request);
  default List<Document> similaritySearch(String query);  // 内部用 SearchRequest.builder().query(query)
  ```
- **`VectorStore`**：
  ```java
  public interface VectorStore extends DocumentWriter, VectorStoreRetriever {
      default String getName();
      void add(List<Document> documents);
      void delete(List<String> idList);
      void delete(Filter.Expression filterExpression);
      default void delete(String filterExpression);
      default <T> Optional<T> getNativeClient();
  }
  ```
  > 注意：**无 `addAll()`**，仅有 `add(List<Document>)`（与用户预期不同，以官网为准）。
- **`Document`**：封装内容（文本存于 `content`/`getText()`，ETL 示例中用 `getContent()`）与 `Map` 元数据（`filename`、`country`、`year` 等）；含 `getId()`、`getMetadata()`、`getFormattedContent(MetadataMode)`。
- **`SearchRequest`**：含 `query`、`topK`(默认4)、`similarityThreshold`(0~1)、`filterExpression`(@Nullable Filter.Expression)；常量 `SIMILARITY_THRESHOLD_ACCEPT_ALL=0.0`、`DEFAULT_TOP_K=4`；Builder：`query()`、`topK()`、`similarityThreshold()`、`filterExpression(...)`。
- **`Filter.Expression`**：元数据过滤表达式；由 `FilterExpressionBuilder`（`b.eq("country","BG")`）或 `FilterExpressionTextParser`（ANTLR4 字符串 DSL：`country == 'UK' && year >= 2020`）构建；支持比较（`== > >= < <= !=`）、逻辑（`AND/OR/NOT`）、集合（`IN/NIN`）、空值（`IS NULL/IS NOT NULL`）。

### 8.2 关键方法签名
```java
List<Document> similaritySearch(SearchRequest request);   // VectorStoreRetriever
void add(List<Document> documents);                       // VectorStore
void delete(List<String> idList);
void delete(Filter.Expression filterExpression);
```

### 8.3 类型间关系
- `VectorStore` **继承** `VectorStoreRetriever`（获得只读 `similaritySearch`）+ **实现** `DocumentWriter`（获得写入能力）。
- `VectorStore` **关联** `Document`（存储与检索）。
- `VectorStore` **依赖** `EmbeddingModel`（写入时由 `EmbeddingModel` 将 `Document` 文本转向量；`VectorStore` 自身不生成嵌入）。
- `SearchRequest` **持有** `Filter.Expression`。
- 实现：`PgVectorStore`（builder(jdbcTemplate, embeddingModel)）、`Neo4jVectorStore`、`AzureVectorStore`、`CassandraVectorStore`、`ChromaVectorStore`、`ElasticsearchVectorStore`、`GemFireVectorStore`、`MariaDBVectorStore`、`MilvusVectorStore`、`MongoDBAtlasVectorStore`、`OpenSearchVectorStore`、`OracleVectorStore`、`PineconeVectorStore`、`QdrantVectorStore`、`RedisVectorStore`、`TypesenseVectorStore`、`WeaviateVectorStore`、`SimpleVectorStore`（仅测试）。

### 8.4 代表性实现类
`PgVectorStore`、`Neo4jVectorStore`、`RedisVectorStore`、`MilvusVectorStore`、`SimpleVectorStore`。

### 8.5 Mermaid（VectorStore 模块）
```mermaid
classDiagram
    class VectorStoreRetriever {
        +List~Document~ similaritySearch(SearchRequest)
    }
    class DocumentWriter {
        +void write(List~Document~)
    }
    class VectorStore {
        +void add(List~Document~)
        +void delete(List~String~)
        +void delete(Filter.Expression)
    }
    class Document
    class SearchRequest
    class Filter.Expression
    class EmbeddingModel
    class PgVectorStore
    class Neo4jVectorStore

    VectorStore --|> VectorStoreRetriever : 继承(只读检索)
    VectorStore ..|> DocumentWriter : 实现(文档写入)
    VectorStore --> Document : 存储/检索
    VectorStore ..> EmbeddingModel : 依赖(文本转向量)
    SearchRequest --> Filter.Expression
    PgVectorStore ..|> VectorStore
    Neo4jVectorStore ..|> VectorStore
```

---

## 9. MCP — Model Context Protocol（api/mcp/mcp-overview.html）

### 9.1 分层架构与核心类型
- **三层架构**（来自 MCP Java SDK，Spring AI 2.0 集成）：
  - **Client/Server 层**：`McpClient`（管理客户端连接，factory：`McpClient.sync(transport)` / `McpClient.async(transport)`）、`McpServer`。
  - **Session 层**：`McpSession`、`McpClientSession`、`McpServerSession`。
  - **Transport 层**：`McpTransport`（JSON-RPC 序列化），及多种实现：STDIO、`HttpClient` SSE、WebFlux SSE、Streamable-HTTP（有状态 / 无状态）。
- **SDK 客户端 / 服务端对象**：`McpSyncClient` / `McpAsyncClient`（由 `McpClient.sync/async` 返回）、`McpSyncServer` / `McpAsyncServer`（由 `McpServer` 返回）。

### 9.2 注解（Spring AI MCP Annotations）
- **服务端注解**：`@McpTool`、`@McpResource`、`@McpPrompt`、`@McpComplete`。
- **客户端注解**：`@McpLogging`、`@McpSampling`、`@McpElicitation`、`@McpProgress`。
- **特殊参数**：`McpSyncServerExchange`、`McpAsyncServerExchange`、`McpTransportContext`、`McpMeta`。
- 自动发现：注解扫描 + Spring Boot Starter 无缝集成。

### 9.3 2.0 特定变更（与类图相关）
- 自 **Spring AI 2.0** 起，原 MCP Java SDK 的 Spring 传输实现（`mcp-spring-webflux`、`mcp-spring-webmvc`）迁移到 Spring AI 自身（包 `org.springframework.ai.mcp.server.webflux.transport` / `...webmvc.transport` 及 client 对应包）。
- Spring AI 2.0 要求 **MCP Java SDK 1.0.0+**。

### 9.4 类型间关系
- `McpClient` **创建** `McpSyncClient` / `McpAsyncClient`（依赖 `McpTransport`）。
- `McpServer` **创建** `McpSyncServer` / `McpAsyncServer`。
- `McpClientSession` / `McpServerSession` **实现** `McpSession`。
- `@McpTool` / `@McpResource` 标注的方法 / 资源经扫描注册为 MCP server 能力；可桥接为 `ToolCallback`（MCP 工具可作为 `ToolCallback` 暴露给 `ChatClient`，具体桥接类「官网未明确列出统一类名」，可标 `McpToolCallback` 作为示意）。
- Transport 实现：`WebFluxSseServerTransportProvider`、`WebFluxStreamableServerTransportProvider`、`WebMvcSseServerTransportProvider`、`WebMvcStreamableServerTransportProvider`、`WebFluxSseClientTransport`、`WebClientStreamableHttpTransport` 等（位于 `org.springframework.ai.mcp` 包）。

### 9.5 代表性实现 / 类型
`McpClient`、`McpServer`、`McpSyncClient`、`McpAsyncClient`、`McpSyncServer`、`McpAsyncServer`、`McpSession`、`McpClientSession`、`McpServerSession`、`McpTransport`、`@McpTool`、`@McpResource`、`@McpPrompt`、`WebFluxSseServerTransportProvider`、`WebMvcStreamableServerTransportProvider`。

### 9.6 Mermaid（MCP 模块）
```mermaid
classDiagram
    class McpClient {
        +McpSyncClient sync(McpTransport)
        +McpAsyncClient async(McpTransport)
    }
    class McpServer {
        +McpSyncServer sync(McpTransport)
        +McpAsyncServer async(McpTransport)
    }
    class McpSyncClient
    class McpAsyncClient
    class McpSyncServer
    class McpAsyncServer
    class McpSession
    class McpClientSession
    class McpServerSession
    class McpTransport
    class ToolCallback

    McpClient --> McpSyncClient
    McpClient --> McpAsyncClient
    McpServer --> McpSyncServer
    McpServer --> McpAsyncServer
    McpClientSession ..|> McpSession
    McpServerSession ..|> McpSession
    McpClient --> McpTransport : 依赖
    McpServer --> McpTransport : 依赖
    McpSyncClient ..> ToolCallback : 桥接为工具(示意)
```

---

## 10. Structured Output（api/structured-output-converter.html）

### 10.1 核心接口 / 类
- **`StructuredOutputConverter<T>`**：
  ```java
  public interface StructuredOutputConverter<T> extends Converter<String, T>, FormatProvider {
  }
  ```
  - 继承 Spring 的 `Converter<String, T>` → 提供 `T convert(String source)`。
  - 继承 `FormatProvider` → 提供 `String getFormat()`（格式指令，如 JSON Schema 说明）。
  > 注：2.0 官网该接口**无 `getInstruction()` 方法**，也无 `convert(String, Class)` 重载；以 `getFormat()` + `convert(String)` 为准（与用户预期不同）。
- **`BeanOutputConverter<T>`**：传入目标类 / `ParameterizedTypeReference`，用 JSON Schema（DRAFT_2020_12）引导 + `JsonMapper` 反序列化；支持 `@JsonPropertyOrder`。
- **`MapOutputConverter`**：继承 `AbstractMessageOutputConverter`，输出 `Map<String,Object>`。
- **`ListOutputConverter`**：继承 `AbstractConversionServiceOutputConverter`，逗号分隔列表 → `List`。
- **`AbstractMessageOutputConverter<T>` / `AbstractConversionServiceOutputConverter<T>`**：基类。
- **`AdvisorParams.ENABLE_NATIVE_STRUCTURED_OUTPUT`**：启用 provider 原生结构化输出（JSON Schema 直送模型，无需 prompt 内格式指令）；支持 OpenAI(GPT-4o+)、Anthropic(Claude 3.5+)、Google GenAI(Gemini 1.5+)、Mistral AI、Ollama(部分)。
- **`EntityParamSpec`**：`entity(Class, spec -> spec.useProviderStructuredOutput().validateSchema())`。

### 10.2 关键方法签名
```java
T convert(String source);          // 来自 Converter<String,T>
String getFormat();                // 来自 FormatProvider
// ChatClient 集成
CallResponseSpec.entity(Class<T>);
CallResponseSpec.entity(ParameterizedTypeReference<T>);
CallResponseSpec.entity(StructuredOutputConverter<T>);
```

### 10.3 类型间关系
- `BeanOutputConverter` / `MapOutputConverter` / `ListOutputConverter` **实现** `StructuredOutputConverter<T>`。
- `StructuredOutputConverter<T>` **继承** `Converter<String,T>` 与 `FormatProvider`。
- `ChatClient.call().entity(...)` 接受 `StructuredOutputConverter` 或目标类型 / `ParameterizedTypeReference`。
- `ChatClient` 经 `AdvisorParams.ENABLE_NATIVE_STRUCTURED_OUTPUT` 启用原生结构化输出（仍走 Advisor 链机制）。

### 10.4 代表性实现类
`BeanOutputConverter`、`MapOutputConverter`、`ListOutputConverter`、`AbstractMessageOutputConverter`、`AbstractConversionServiceOutputConverter`。

### 10.5 Mermaid（Structured Output 模块）
```mermaid
classDiagram
    class Converter~S,T~
    class FormatProvider {
        +String getFormat()
    }
    class StructuredOutputConverter~T~ {
        +T convert(String)
    }
    class BeanOutputConverter~T~
    class MapOutputConverter
    class ListOutputConverter
    class ChatClient

    StructuredOutputConverter --|> Converter : 继承
    StructuredOutputConverter --|> FormatProvider : 继承
    BeanOutputConverter ..|> StructuredOutputConverter
    MapOutputConverter ..|> StructuredOutputConverter
    ListOutputConverter ..|> StructuredOutputConverter
    ChatClient ..> StructuredOutputConverter : entity()
```

---

## 11. Document ETL Pipeline（api/etl-pipeline.html）

### 11.1 核心接口 / 类
- **`Document`**：数据载体，含文本（`getText()`，被 `EmbeddingModel.getEmbeddingContent` 调用；ETL 示例中亦见 `getContent()`）与 `Map` 元数据（`getMetadata()`）；构造 `new Document(String text, Map<String,Object> metadata)`；方法含 `getId()`、`getFormattedContent(MetadataMode)`。
- **`DocumentReader`**：`extends Supplier<List<Document>>`；默认 `read()` 调 `get()`。实现：`PagePdfDocumentReader`、`ParagraphPdfDocumentReader`、`JsonReader`、`TextReader`、`JsoupDocumentReader`、`MarkdownDocumentReader`、`TikaDocumentReader`。
- **`DocumentTransformer`**：`extends Function<List<Document>, List<Document>>`；默认 `transform(...)` 调 `apply()`。
- **`TextSplitter`**（抽象基类，`extends DocumentTransformer`）：文档切分以适配上下文窗口。实现 `TokenTextSplitter`（builder：`encodingType` 默认 CL100K_BASE、`chunkSize` 默认 800 等；2.0 起小文本不再按标点切分）。
- 其他 `DocumentTransformer`：`KeywordMetadataEnricher`（`excerpt_keywords`）、`SummaryMetadataEnricher`（`section_summary`）、`ContentFormatTransformer`。
- **`DocumentWriter`**：`extends Consumer<List<Document>>`；默认 `write(...)` 调 `accept()`。**`VectorStore` 实现 `DocumentWriter`**（即 ETL 末端把 `Document` 写入向量库）。实现：`VectorStore`、`FileDocumentWriter`。

### 11.2 关键方法签名
```java
List<Document> read();                       // DocumentReader (Supplier.get)
List<Document> transform(List<Document>);   // DocumentTransformer (Function.apply)
void write(List<Document>);                 // DocumentWriter (Consumer.accept)
List<Document> apply(List<Document>);       // TextSplitter
```

### 11.3 类型间关系
- ETL 三件套类型关系：**`DocumentReader` = `Supplier<List<Document>>`**、**`DocumentTransformer` = `Function<List<Document>, List<Document>>`**、**`DocumentWriter` = `Consumer<List<Document>>`**。
- `TextSplitter` **继承** `DocumentTransformer`。
- `VectorStore` **实现** `DocumentWriter`（ETL 末端 `vectorStore.write(tokenTextSplitter.apply(reader.read()))`）。
- `DocumentReader` **产生** `Document`；`DocumentTransformer` **处理** `Document`；`DocumentWriter` **消费** `Document`。
- `EmbeddingModel.embed(Document)` 在写入向量库前被调用（文本→向量）。

### 11.4 代表性实现类
`PagePdfDocumentReader`、`TextReader`、`JsonReader`、`TokenTextSplitter`、`KeywordMetadataEnricher`、`VectorStore`（作为 writer）、`FileDocumentWriter`。

### 11.5 Mermaid（ETL 模块）
```mermaid
classDiagram
    class Document {
        +String getText()
        +Map getMetadata()
    }
    class DocumentReader {
        +List~Document~ read()
    }
    class DocumentTransformer {
        +List~Document~ transform(List~Document~)
    }
    class TextSplitter
    class TokenTextSplitter
    class DocumentWriter {
        +void write(List~Document~)
    }
    class VectorStore
    class PagePdfDocumentReader

    DocumentReader ..> Document : 产生
    DocumentTransformer ..> Document : 处理
    DocumentWriter ..> Document : 消费
    TextSplitter --|> DocumentTransformer : 继承
    TokenTextSplitter --|> TextSplitter
    VectorStore ..|> DocumentWriter : 实现
    PagePdfDocumentReader ..|> DocumentReader
```

---

## 12. Testing / Evaluation（api/testing.html）

### 12.1 核心接口 / 类
- **`Evaluator`**（@FunctionalInterface）：
  ```java
  @FunctionalInterface
  public interface Evaluator {
      EvaluationResponse evaluate(EvaluationRequest evaluationRequest);
  }
  ```
- **`EvaluationRequest`**：`userText`(String)、`dataList`(List<Content>，如 RAG 上下文)、`responseContent`(String)。
- **`EvaluationResponse`**：含 `isPass()` 等方法。
- **`RelevancyEvaluator`**：`Evaluator` 实现，基于「用户问题 + 模型响应 + 检索上下文」用 prompt 模板评估相关性；构造 `new RelevancyEvaluator(ChatClient.Builder)`；可 `.promptTemplate(...)` 自定义。
- **`FactCheckingEvaluator`**：`Evaluator` 实现，校验响应事实是否得到上下文支持；构造 `new FactCheckingEvaluator(ChatClient.Builder)`；可用 Bespoke Minicheck（经 Ollama）。
- `RetrievalAugmentationAdvisor`、`QuestionAnswerAdvisor` 在集成测试中常被评估（其上下文经 `RetrievalAugmentationAdvisor.DOCUMENT_CONTEXT` 取出）。

### 12.2 关键方法签名
```java
EvaluationResponse evaluate(EvaluationRequest request);   // Evaluator
boolean isPass();                                          // EvaluationResponse
```

### 12.3 类型间关系
- `RelevancyEvaluator` / `FactCheckingEvaluator` **实现** `Evaluator`。
- `Evaluator.evaluate(...)` **消费** `EvaluationRequest` 并**产生** `EvaluationResponse`。
- `RelevancyEvaluator` / `FactCheckingEvaluator` **持有** `ChatClient.Builder`（用 LLM 做评估）。
- 评估常配合 `RetrievalAugmentationAdvisor` / `QuestionAnswerAdvisor`（RAG 链路）使用。

### 12.4 代表性实现类
`RelevancyEvaluator`、`FactCheckingEvaluator`、（官网未明确列出统一的 `TestingChatModel` / mock 类——测试主要依赖真实 `ChatClient` 与 `Evaluator` 实现）。

### 12.5 Mermaid（Testing/Evaluation 模块）
```mermaid
classDiagram
    class Evaluator {
        +EvaluationResponse evaluate(EvaluationRequest)
    }
    class EvaluationRequest {
        +String userText
        +List~Content~ dataList
        +String responseContent
    }
    class EvaluationResponse {
        +boolean isPass()
    }
    class RelevancyEvaluator
    class FactCheckingEvaluator
    class ChatClient.Builder

    RelevancyEvaluator ..|> Evaluator
    FactCheckingEvaluator ..|> Evaluator
    Evaluator ..> EvaluationRequest : 输入
    Evaluator ..> EvaluationResponse : 输出
    RelevancyEvaluator --> ChatClient.Builder : 持有
    FactCheckingEvaluator --> ChatClient.Builder : 持有
```

---

## 附录 A：跨模块主线类图（拼装参考）

> 将下列各模块图按「应用层 → 编排层 → 模型抽象层 → 检索存储层 → 集成/工具/文档层」拼装即可得到全局类图。下方给出精简主线版（仅含关键类型与依赖方向），绘制交互式画布时可逐模块展开。

```mermaid
classDiagram
    %% 应用层
    ChatClient --> ChatModel : 持有
    ChatClient --> "1..*" Advisor : 编排链
    %% 编排层
    CallAdvisor --|> Advisor
    StreamAdvisor --|> Advisor
    ToolCallingAdvisor ..|> ToolAdvisor
    ToolCallingAdvisor ..|> CallAdvisor
    ToolCallingAdvisor ..|> StreamAdvisor
    QuestionAnswerAdvisor ..|> Advisor
    MessageChatMemoryAdvisor ..|> Advisor
    ToolCallingAdvisor --> ToolCallingManager
    ToolCallingManager --> ToolCallback : call()
    %% 模型抽象层
    ChatModel --|> Model~Prompt,ChatResponse~
    EmbeddingModel --|> Model~EmbeddingRequest,EmbeddingResponse~
    ImageModel --|> Model~ImagePrompt,ImageResponse~
    %% 检索存储层
    VectorStore --|> VectorStoreRetriever
    VectorStore ..|> DocumentWriter
    VectorStore --> Document
    VectorStore ..> EmbeddingModel : 文本转向量
    %% 集成/工具/文档
    ChatClient --> McpClient
    McpClient --> McpSyncClient
    DocumentReader ..> Document
    DocumentTransformer ..> Document
    DocumentWriter ..> Document
    VectorStore ..|> DocumentWriter
    %% 结构化输出
    BeanOutputConverter ..|> StructuredOutputConverter
    ChatClient ..> StructuredOutputConverter : entity()
    %% 评估
    RelevancyEvaluator ..|> Evaluator
```

---

## 附录 B：与用户背景假设的偏差记录（以 2.0 官网为准）

| 用户背景假设 | 2.0 官网真实情况 | 文档处理 |
|---|---|---|
| 拆分为 `EmbeddingClient` | 官网 embeddings 页呈现 `EmbeddingModel` 接口（extends `Model<EmbeddingRequest,EmbeddingResponse>`），未见独立 `EmbeddingClient` | 以 `EmbeddingModel` 为准，注明校正 |
| Advisor 参数为 `AdvisedRequest` | 2.0 已重命名为 `ChatClientRequest` / `ChatClientResponse` | 全程使用 2.0 真实命名 |
| `StructuredOutputConverter.getInstruction()` / `convert(String, Class)` | 实际接口为 `getFormat()`（来自 `FormatProvider`）+ `convert(String)`（来自 `Converter`） | 以真实方法为准 |
| `VectorStore.addAll(...)` | 官网仅 `add(List<Document>)`，无 `addAll` | 注明无 `addAll` |
| `ToolCallingAdvisor` 实现 `CallAdvisor`/`StreamAdvisor` | 官网明确其「实现 `ToolAdvisor` 标记接口」，作为内置 Advisor 参与 call/stream 链 | 同时标注 `ToolAdvisor` 与 Advisor 链参与 |

> 全文类名 / 方法名均取自 https://docs.spring.io/spring-ai/reference/ 下 2.0 真实页面；未臆造不存在的类。如某类型官网未明确列出具体类名，已在文中标注「（官网未明确列出）」。
