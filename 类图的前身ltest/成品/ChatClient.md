



```java
/*
 * Copyright 2023-present the original author or authors.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *      https://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

package org.springframework.ai.chat.client;

import java.net.URL;
import java.nio.charset.Charset;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.function.Consumer;

import io.micrometer.observation.ObservationRegistry;
import org.jspecify.annotations.Nullable;
import reactor.core.publisher.Flux;

import org.springframework.ai.chat.client.advisor.ToolCallingAdvisor;
import org.springframework.ai.chat.client.advisor.api.Advisor;
import org.springframework.ai.chat.client.advisor.observation.AdvisorObservationConvention;
import org.springframework.ai.chat.client.observation.ChatClientObservationConvention;
import org.springframework.ai.chat.messages.Message;
import org.springframework.ai.chat.model.ChatModel;
import org.springframework.ai.chat.model.ChatResponse;
import org.springframework.ai.chat.prompt.ChatOptions;
import org.springframework.ai.chat.prompt.Prompt;
import org.springframework.ai.content.Media;
import org.springframework.ai.converter.StructuredOutputConverter;
import org.springframework.ai.template.TemplateRenderer;
import org.springframework.ai.tool.ToolCallback;
import org.springframework.ai.tool.ToolCallbackProvider;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.core.io.Resource;
import org.springframework.util.Assert;
import org.springframework.util.MimeType;

/**
 * Client to perform stateless requests to an AI Model, using a fluent API.
 * <p>
 * Use {@link ChatClient#builder(ChatModel)} to prepare an instance.
 *
 * @author Mark Pollack
 * @author Christian Tzolov
 * @author Josh Long
 * @author Arjen Poutsma
 * @author Thomas Vitale
 * @since 1.0.0
 */
public interface ChatClient {

    static ChatClient create(ChatModel chatModel) {
       return create(chatModel, ObservationRegistry.NOOP);
    }

    static ChatClient create(ChatModel chatModel, ObservationRegistry observationRegistry) {
       return create(chatModel, observationRegistry, null, null);
    }

    static ChatClient create(ChatModel chatModel, ObservationRegistry observationRegistry,
          @Nullable ChatClientObservationConvention chatClientObservationConvention,
          @Nullable AdvisorObservationConvention advisorObservationConvention) {
       Assert.notNull(chatModel, "chatModel cannot be null");
       Assert.notNull(observationRegistry, "observationRegistry cannot be null");
       return builder(chatModel, observationRegistry, chatClientObservationConvention, advisorObservationConvention)
          .build();
    }

    static Builder builder(ChatModel chatModel) {
       return builder(chatModel, ObservationRegistry.NOOP, null, null);
    }

    static Builder builder(ChatModel chatModel, ObservationRegistry observationRegistry,
          @Nullable ChatClientObservationConvention chatClientObservationConvention,
          @Nullable AdvisorObservationConvention advisorObservationConvention) {
       return builder(chatModel, observationRegistry, chatClientObservationConvention, advisorObservationConvention,
             null);
    }

    /**
     * Creates a {@link Builder} for constructing a {@link ChatClient}.
     * <p>
     * When {@code toolCallingAdvisorBuilder} is {@code null}, a default
     * {@link org.springframework.ai.chat.client.advisor.ToolCallingAdvisor} is created
     * with a {@link org.springframework.ai.model.tool.ToolCallingManager} backed by the
     * supplied {@code observationRegistry}.
     * <p>
     * When {@code toolCallingAdvisorBuilder} is non-null it is used as-is. The caller is
     * then responsible for configuring the builder's
     * {@link org.springframework.ai.model.tool.ToolCallingManager}, including any
     * {@link io.micrometer.observation.ObservationRegistry}, since the supplied
     * {@code observationRegistry} will not be automatically applied to it.
     * @param chatModel the chat model to use
     * @param observationRegistry the observation registry for client-level observations;
     * also used to configure the default {@code ToolCallingManager} when
     * {@code toolCallingAdvisorBuilder} is {@code null}
     * @param chatClientObservationConvention optional custom observation convention for
     * the chat client
     * @param advisorObservationConvention optional custom observation convention for
     * advisors
     * @param toolCallingAdvisorBuilder optional builder for the
     * {@link org.springframework.ai.chat.client.advisor.ToolCallingAdvisor}; when
     * {@code null} a default is created
     * @return a new {@link Builder}
     */
    static Builder builder(ChatModel chatModel, ObservationRegistry observationRegistry,
          @Nullable ChatClientObservationConvention chatClientObservationConvention,
          @Nullable AdvisorObservationConvention advisorObservationConvention,
          ToolCallingAdvisor.@Nullable Builder<?> toolCallingAdvisorBuilder) {
       Assert.notNull(chatModel, "chatModel cannot be null");
       Assert.notNull(observationRegistry, "observationRegistry cannot be null");

       return new DefaultChatClientBuilder(chatModel, observationRegistry, chatClientObservationConvention,
             advisorObservationConvention, toolCallingAdvisorBuilder);
    }

    ChatClientRequestSpec prompt();

    ChatClientRequestSpec prompt(String content);

    ChatClientRequestSpec prompt(Prompt prompt);

    /**
     * Return a {@link ChatClient.Builder} to create a new {@link ChatClient} whose
     * settings are replicated from the default {@link ChatClientRequestSpec} of this
     * client.
     */
    Builder mutate();

    interface PromptUserSpec {

       PromptUserSpec text(String text);

       PromptUserSpec text(Resource text, Charset charset);

       PromptUserSpec text(Resource text);

       PromptUserSpec params(Map<String, Object> p);

       PromptUserSpec param(String k, Object v);

       PromptUserSpec media(Media... media);

       PromptUserSpec media(MimeType mimeType, URL url);

       PromptUserSpec media(MimeType mimeType, Resource resource);

       PromptUserSpec metadata(Map<String, Object> metadata);

       PromptUserSpec metadata(String k, Object v);

    }

    /**
     * Specification for a prompt system.
     */
    interface PromptSystemSpec {

       PromptSystemSpec text(String text);

       PromptSystemSpec text(Resource text, Charset charset);

       PromptSystemSpec text(Resource text);

       PromptSystemSpec params(Map<String, Object> p);

       PromptSystemSpec param(String k, Object v);

       PromptSystemSpec metadata(Map<String, Object> metadata);

       PromptSystemSpec metadata(String k, Object v);

    }

    interface AdvisorSpec {

       AdvisorSpec param(String k, Object v);

       AdvisorSpec params(Map<String, Object> p);

       AdvisorSpec advisors(Advisor... advisors);

       AdvisorSpec advisors(List<Advisor> advisors);

    }

    /**
     * Configures optional behaviour for {@code entity(...)} calls. Options may be
     * combined.
     */
    interface EntityParamSpec {

       /**
        * Delivers the JSON schema to the AI provider as an API-level constraint rather
        * than appending it as prompt text. Has no effect if the underlying
        * {@link org.springframework.ai.chat.model.ChatModel} does not support
        * {@link org.springframework.ai.model.tool.StructuredOutputChatOptions}.
        *
        * <p>
        * <b>Not enabled by default</b> because native structured output support varies
        * across models and providers. Known limitations:
        * <ul>
        * <li><b>Ollama</b>: models with a built-in reasoning/thinking mode (e.g.
        * {@code qwen3:8b}, {@code qwen3.5:9b}) may return plain text instead of JSON,
        * causing deserialization failures. Use {@link #validateSchema()} alongside this
        * option for automatic retry, or switch to a non-reasoning model such as
        * {@code llama3.1:latest}.</li>
        * <li><b>OpenAI</b>: the Structured Outputs API does not accept a top-level JSON
        * array schema. Requesting a {@code List<T>} with this option enabled will fail.
        * Wrap the list in a container record or use the default prompt-based approach
        * instead.</li>
        * </ul>
        */
       EntityParamSpec useProviderStructuredOutput();

       /**
        * Validates the model's JSON response against the entity schema and retries with
        * the error feedback on failure, up to {@code maxRepeatAttempts} times (default:
        * 3). Streaming is not supported.
        */
       EntityParamSpec validateSchema();

    }

    interface CallResponseSpec {

       /**
        * Deserializes the response into a {@code T} instance, with behaviour configured
        * via the {@code entityParamSpecConsumer}.
        * @param type the target parameterized type
        * @param entityParamSpecConsumer configures options such as
        * {@link EntityParamSpec#useProviderStructuredOutput()} and
        * {@link EntityParamSpec#validateSchema()}
        * @return the deserialized entity, or {@code null} if the response is empty
        */
       <T> @Nullable T entity(ParameterizedTypeReference<T> type, Consumer<EntityParamSpec> entityParamSpecConsumer);

       /**
        * Deserializes the response into a {@code T} instance.
        * @param type the target parameterized type
        * @return the deserialized entity, or {@code null} if the response is empty
        */
       <T> @Nullable T entity(ParameterizedTypeReference<T> type);

       /**
        * Deserializes the response using the given converter, with behaviour configured
        * via the {@code entityParamSpecConsumer}.
        * @param structuredOutputConverter the converter for parsing and schema
        * resolution
        * @param entityParamSpecConsumer configures options such as
        * {@link EntityParamSpec#useProviderStructuredOutput()} and
        * {@link EntityParamSpec#validateSchema()}
        * @return the deserialized entity, or {@code null} if the response is empty
        */
       <T> @Nullable T entity(StructuredOutputConverter<T> structuredOutputConverter,
             Consumer<EntityParamSpec> entityParamSpecConsumer);

       /**
        * Deserializes the response using the given converter.
        * @param structuredOutputConverter the converter for parsing and schema
        * resolution
        * @return the deserialized entity, or {@code null} if the response is empty
        */
       <T> @Nullable T entity(StructuredOutputConverter<T> structuredOutputConverter);

       /**
        * Deserializes the response into a {@code T} instance, with behaviour configured
        * via the {@code entityParamSpecConsumer}.
        * @param type the target class
        * @param entityParamSpecConsumer configures options such as
        * {@link EntityParamSpec#useProviderStructuredOutput()} and
        * {@link EntityParamSpec#validateSchema()}
        * @return the deserialized entity, or {@code null} if the response is empty
        */
       <T> @Nullable T entity(Class<T> type, Consumer<EntityParamSpec> entityParamSpecConsumer);

       /**
        * Deserializes the response into a {@code T} instance.
        * @param type the target class
        * @return the deserialized entity, or {@code null} if the response is empty
        */
       <T> @Nullable T entity(Class<T> type);

       ChatClientResponse chatClientResponse();

       @Nullable ChatResponse chatResponse();

       @Nullable String content();

       /**
        * Returns a {@link ResponseEntity} containing both the complete
        * {@link ChatResponse} object and a specific entity type, with behaviour
        * configured via the {@code entityParamSpecConsumer}.
        * @param type the target class
        * @param entityParamSpecConsumer configures options such as
        * {@link EntityParamSpec#useProviderStructuredOutput()} and
        * {@link EntityParamSpec#validateSchema()}
        * @return the {@link ResponseEntity} containing both the complete
        * {@link ChatResponse} object and the deserialized entity
        */
       <T> ResponseEntity<ChatResponse, T> responseEntity(Class<T> type,
             Consumer<EntityParamSpec> entityParamSpecConsumer);

       /**
        * Returns a {@link ResponseEntity} containing both the complete
        * {@link ChatResponse} object and a specific entity type.
        * @param type the target class
        * @return the {@link ResponseEntity} containing both the complete
        * {@link ChatResponse} object and the deserialized entity
        */
       <T> ResponseEntity<ChatResponse, T> responseEntity(Class<T> type);

       /**
        * Returns a {@link ResponseEntity} containing both the complete
        * {@link ChatResponse} object and a specific entity type, with behaviour
        * configured via the {@code entityParamSpecConsumer}.
        * @param type the target parameterized type
        * @param entityParamSpecConsumer configures options such as
        * {@link EntityParamSpec#useProviderStructuredOutput()} and
        * {@link EntityParamSpec#validateSchema()}
        * @return the {@link ResponseEntity} containing both the complete
        * {@link ChatResponse} object and the deserialized entity
        */
       <T> ResponseEntity<ChatResponse, T> responseEntity(ParameterizedTypeReference<T> type,
             Consumer<EntityParamSpec> entityParamSpecConsumer);

       /**
        * Returns a {@link ResponseEntity} containing both the complete
        * {@link ChatResponse} object and a {@link Collection} of entity types.
        * @param type the target parameterized type
        * @return the {@link ResponseEntity} containing both the complete
        * {@link ChatResponse} object and the deserialized entities
        */
       <T> ResponseEntity<ChatResponse, T> responseEntity(ParameterizedTypeReference<T> type);

       /**
        * Returns a {@link ResponseEntity} containing both the complete
        * {@link ChatResponse} object and an entity converted using a specified
        * {@link StructuredOutputConverter}, with behaviour configured via the
        * {@code entityParamSpecConsumer}.
        * @param structuredOutputConverter the converter for parsing and schema
        * resolution
        * @param entityParamSpecConsumer configures options such as
        * {@link EntityParamSpec#useProviderStructuredOutput()} and
        * {@link EntityParamSpec#validateSchema()}
        * @return the {@link ResponseEntity} containing both the complete
        * {@link ChatResponse} object and the deserialized entity
        */
       <T> ResponseEntity<ChatResponse, T> responseEntity(StructuredOutputConverter<T> structuredOutputConverter,
             Consumer<EntityParamSpec> entityParamSpecConsumer);

       /**
        * Returns a {@link ResponseEntity} containing both the complete
        * {@link ChatResponse} object and an entity converted using a specified
        * {@link StructuredOutputConverter}.
        * @param structuredOutputConverter the converter for parsing and schema
        * resolution
        * @return the {@link ResponseEntity} containing both the complete
        * {@link ChatResponse} object and the deserialized entity
        */
       <T> ResponseEntity<ChatResponse, T> responseEntity(StructuredOutputConverter<T> structuredOutputConverter);

    }

    interface StreamResponseSpec {

       Flux<ChatClientResponse> chatClientResponse();

       Flux<ChatResponse> chatResponse();

       Flux<String> content();

    }

    interface ChatClientRequestSpec {

       /**
        * Return a {@link ChatClient.Builder} to create a new {@link ChatClient} whose
        * settings are replicated from this {@link ChatClientRequest}.
        */
       Builder mutate();

       ChatClientRequestSpec advisors(Consumer<AdvisorSpec> consumer);

       ChatClientRequestSpec advisors(Advisor... advisors);

       ChatClientRequestSpec advisors(List<Advisor> advisors);

       ChatClientRequestSpec messages(Message... messages);

       ChatClientRequestSpec messages(List<Message> messages);

       <B extends ChatOptions.Builder<?>> ChatClientRequestSpec options(B customizer);

       /**
        * Register one or more tools for this chat request. The method accepts a
        * heterogeneous mix of tool representations and routes each element to the
        * appropriate internal list automatically:
        *
        * <ul>
        * <li>{@link org.springframework.ai.tool.ToolCallback} — registered directly as a
        * callback.</li>
        * <li>{@link org.springframework.ai.tool.ToolCallbackProvider} — registered
        * directly as a provider; its callbacks are resolved lazily at request time.</li>
        * <li>{@code ToolCallback[]} or {@code ToolCallbackProvider[]} — every element of
        * the array is registered as above.</li>
        * <li>{@link java.util.Collection} — iterated and each element is dispatched by
        * the same rules.</li>
        * <li>Any other object — treated as a {@code @Tool}-annotated POJO; a
        * {@link org.springframework.ai.tool.ToolCallback} is generated for each
        * {@link org.springframework.ai.tool.annotation.Tool}-annotated method it
        * contains.</li>
        * </ul>
        *
        * <p>
        * Mixed calls are fully supported:
        *
        * <pre>{@code
        * chatClient.prompt()
        *     .tools(new DateTimeTools(), existingCallback, myProvider)
        *     .toolContext(Map.of("tenantId", "acme"))
        *     .call().content();
        * }</pre>
        *
        * <p>
        * Tools registered here are available only for this specific request. Use
        * {@link Builder#defaultTools(Object...)} to register tools that apply to every
        * request built from the same {@link Builder}.
        * @param tools tool objects to register; must not be {@code null} and must not
        * contain {@code null} elements
        * @return this spec for chaining
        * @throws IllegalArgumentException if {@code tools} is {@code null}, contains
        * {@code null} elements, or if a POJO argument has no
        * {@link org.springframework.ai.tool.annotation.Tool}-annotated methods
        */
       ChatClientRequestSpec tools(Object... tools);

       /**
        * @deprecated as of 2.0.0, in favor of {@link #tools(Object...)}. To be removed
        * in 3.0.0.
        */
       @Deprecated(since = "2.0.0", forRemoval = true)
       ChatClientRequestSpec toolCallbacks(ToolCallback... toolCallbacks);

       /**
        * @deprecated as of 2.0.0, in favor of {@link #tools(Object...)}. To be removed
        * in 3.0.0.
        */
       @Deprecated(since = "2.0.0", forRemoval = true)
       ChatClientRequestSpec toolCallbacks(List<ToolCallback> toolCallbacks);

       /**
        * @deprecated as of 2.0.0, in favor of {@link #tools(Object...)}. To be removed
        * in 3.0.0.
        */
       @Deprecated(since = "2.0.0", forRemoval = true)
       ChatClientRequestSpec toolCallbacks(ToolCallbackProvider... toolCallbackProviders);

       ChatClientRequestSpec toolContext(Map<String, Object> toolContext);

       ChatClientRequestSpec system(String text);

       ChatClientRequestSpec system(Resource textResource, Charset charset);

       ChatClientRequestSpec system(Resource text);

       ChatClientRequestSpec system(Consumer<PromptSystemSpec> consumer);

       ChatClientRequestSpec user(String text);

       ChatClientRequestSpec user(Resource text, Charset charset);

       ChatClientRequestSpec user(Resource text);

       ChatClientRequestSpec user(Consumer<PromptUserSpec> consumer);

       ChatClientRequestSpec templateRenderer(TemplateRenderer templateRenderer);

       CallResponseSpec call();

       StreamResponseSpec stream();

    }

    /**
     * A mutable builder for creating a {@link ChatClient}.
     */
    interface Builder {

       Builder defaultAdvisors(Advisor... advisors);

       Builder defaultAdvisors(Consumer<AdvisorSpec> advisorSpecConsumer);

       Builder defaultAdvisors(List<Advisor> advisors);

       Builder defaultOptions(ChatOptions.Builder chatOptions);

       Builder defaultUser(String text);

       Builder defaultUser(Resource text, Charset charset);

       Builder defaultUser(Resource text);

       Builder defaultUser(Consumer<PromptUserSpec> userSpecConsumer);

       Builder defaultSystem(String text);

       Builder defaultSystem(Resource text, Charset charset);

       Builder defaultSystem(Resource text);

       Builder defaultSystem(Consumer<PromptSystemSpec> systemSpecConsumer);

       Builder defaultTemplateRenderer(TemplateRenderer templateRenderer);

       /**
        * Register one or more default tools that will be available to every request
        * built from this {@link Builder}. The method accepts the same heterogeneous mix
        * of tool representations as {@link ChatClientRequestSpec#tools(Object...)} and
        * applies the same automatic dispatch rules:
        *
        * <ul>
        * <li>{@link org.springframework.ai.tool.ToolCallback} — registered directly as a
        * callback.</li>
        * <li>{@link org.springframework.ai.tool.ToolCallbackProvider} — registered
        * directly as a provider; its callbacks are resolved lazily at request time.</li>
        * <li>{@code ToolCallback[]} or {@code ToolCallbackProvider[]} — every element of
        * the array is registered as above.</li>
        * <li>{@link java.util.Collection} — iterated and each element is dispatched by
        * the same rules.</li>
        * <li>Any other object — treated as a {@code @Tool}-annotated POJO; a
        * {@link org.springframework.ai.tool.ToolCallback} is generated for each
        * {@link org.springframework.ai.tool.annotation.Tool}-annotated method it
        * contains.</li>
        * </ul>
        *
        * <p>
        * Default tools are shared across all requests produced by {@link ChatClient}
        * instances built from this builder. If a request also provides its own tools via
        * {@link ChatClientRequestSpec#tools(Object...)}, those runtime tools completely
        * override the defaults for that request.
        *
        * <p>
        * WARNING: Because default tools are shared, be careful not to register tools
        * that should only be available in specific contexts.
        * @param tools tool objects to register; must not be {@code null} and must not
        * contain {@code null} elements
        * @return this builder for chaining
        * @throws IllegalArgumentException if {@code tools} is {@code null}, contains
        * {@code null} elements, or if a POJO argument has no
        * {@link org.springframework.ai.tool.annotation.Tool}-annotated methods
        */
       Builder defaultTools(Object... tools);

       /**
        * @deprecated as of 2.0.0, in favor of {@link #defaultTools(Object...)}. To be
        * removed in 3.0.0.
        */
       @Deprecated(since = "2.0.0", forRemoval = true)
       Builder defaultToolCallbacks(ToolCallback... toolCallbacks);

       /**
        * @deprecated as of 2.0.0, in favor of {@link #defaultTools(Object...)}. To be
        * removed in 3.0.0.
        */
       @Deprecated(since = "2.0.0", forRemoval = true)
       Builder defaultToolCallbacks(List<ToolCallback> toolCallbacks);

       /**
        * @deprecated as of 2.0.0, in favor of {@link #defaultTools(Object...)}. To be
        * removed in 3.0.0.
        */
       @Deprecated(since = "2.0.0", forRemoval = true)
       Builder defaultToolCallbacks(ToolCallbackProvider... toolCallbackProviders);

       Builder defaultToolContext(Map<String, Object> toolContext);

       Builder clone();

       ChatClient build();

    }

}
```



```java
/*
 * Copyright 2023-present the original author or authors.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *      https://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

package org.springframework.ai.chat.client;

import java.io.IOException;
import java.net.URISyntaxException;
import java.net.URL;
import java.nio.charset.Charset;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.function.Consumer;

import io.micrometer.observation.Observation;
import io.micrometer.observation.ObservationRegistry;
import io.micrometer.observation.contextpropagation.ObservationThreadLocalAccessor;
import org.jspecify.annotations.Nullable;
import reactor.core.publisher.Flux;

import org.springframework.ai.chat.client.advisor.ChatModelCallAdvisor;
import org.springframework.ai.chat.client.advisor.ChatModelStreamAdvisor;
import org.springframework.ai.chat.client.advisor.DefaultAroundAdvisorChain;
import org.springframework.ai.chat.client.advisor.StructuredOutputValidationAdvisor;
import org.springframework.ai.chat.client.advisor.ToolCallingAdvisor;
import org.springframework.ai.chat.client.advisor.api.Advisor;
import org.springframework.ai.chat.client.advisor.api.BaseAdvisorChain;
import org.springframework.ai.chat.client.advisor.api.MemoryAdvisor;
import org.springframework.ai.chat.client.advisor.api.ToolAdvisor;
import org.springframework.ai.chat.client.advisor.observation.AdvisorObservationConvention;
import org.springframework.ai.chat.client.observation.ChatClientObservationContext;
import org.springframework.ai.chat.client.observation.ChatClientObservationConvention;
import org.springframework.ai.chat.client.observation.ChatClientObservationDocumentation;
import org.springframework.ai.chat.client.observation.DefaultChatClientObservationConvention;
import org.springframework.ai.chat.messages.AbstractMessage;
import org.springframework.ai.chat.messages.Message;
import org.springframework.ai.chat.model.ChatModel;
import org.springframework.ai.chat.model.ChatResponse;
import org.springframework.ai.chat.model.Generation;
import org.springframework.ai.chat.prompt.ChatOptions;
import org.springframework.ai.chat.prompt.Prompt;
import org.springframework.ai.content.Media;
import org.springframework.ai.converter.BeanOutputConverter;
import org.springframework.ai.converter.StructuredOutputConverter;
import org.springframework.ai.support.ToolCallbacks;
import org.springframework.ai.template.TemplateRenderer;
import org.springframework.ai.template.st.StTemplateRenderer;
import org.springframework.ai.tool.ToolCallback;
import org.springframework.ai.tool.ToolCallbackProvider;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.core.io.Resource;
import org.springframework.util.Assert;
import org.springframework.util.CollectionUtils;
import org.springframework.util.MimeType;
import org.springframework.util.StringUtils;

/**
 * The default implementation of {@link ChatClient} as created by the
 * {@link Builder#build()} } method.
 *
 * @author Mark Pollack
 * @author Christian Tzolov
 * @author Josh Long
 * @author Arjen Poutsma
 * @author Soby Chacko
 * @author Dariusz Jedrzejczyk
 * @author Thomas Vitale
 * @author Jonatan Ivanov
 * @author Wenli Tian
 * @author Sebastien Deleuze
 * @since 1.0.0
 */
public class DefaultChatClient implements ChatClient {

    private static final ChatClientObservationConvention DEFAULT_CHAT_CLIENT_OBSERVATION_CONVENTION = new DefaultChatClientObservationConvention();

    private static final TemplateRenderer DEFAULT_TEMPLATE_RENDERER = StTemplateRenderer.builder().build();

    private static final ChatClientMessageAggregator CHAT_CLIENT_MESSAGE_AGGREGATOR = new ChatClientMessageAggregator();

    private final DefaultChatClientRequestSpec defaultChatClientRequest;

    public DefaultChatClient(DefaultChatClientRequestSpec defaultChatClientRequest) {
       Assert.notNull(defaultChatClientRequest, "defaultChatClientRequest cannot be null");
       this.defaultChatClientRequest = defaultChatClientRequest;
    }

    @Override
    public ChatClientRequestSpec prompt() {
       return new DefaultChatClientRequestSpec(this.defaultChatClientRequest);
    }

    @Override
    public ChatClientRequestSpec prompt(String content) {
       Assert.hasText(content, "content cannot be null or empty");
       return prompt(new Prompt(content));
    }

    @Override
    public ChatClientRequestSpec prompt(Prompt prompt) {
       Assert.notNull(prompt, "prompt cannot be null");

       DefaultChatClientRequestSpec spec = new DefaultChatClientRequestSpec(this.defaultChatClientRequest);

       // Messages
       if (prompt.getInstructions() != null) {
          spec.messages(prompt.getInstructions());
       }

       // ChatOptions
       if (prompt.getOptions() != null) {
          ChatOptions.Builder<?> requestOptionsBuilder = prompt.getOptions().mutate();
          if (spec.getOptionsCustomizer() != null) {
             spec.getOptionsCustomizer().combineWith(requestOptionsBuilder);
          }
          else {
             spec.options(requestOptionsBuilder);
          }
       }

       return spec;
    }

    /**
     * Return a {@link ChatClient.Builder} to create a new {@link ChatClient} whose
     * settings are replicated from this {@link ChatClientRequest}.
     */
    @Override
    public Builder mutate() {
       return this.defaultChatClientRequest.mutate();
    }

    public static class DefaultPromptUserSpec implements PromptUserSpec {

       private final Map<String, Object> params = new HashMap<>();

       private final Map<String, Object> metadata = new HashMap<>();

       private final List<Media> media = new ArrayList<>();

       private @Nullable String text;

       @Override
       public PromptUserSpec media(Media... media) {
          Assert.notNull(media, "media cannot be null");
          Assert.noNullElements(media, "media cannot contain null elements");
          this.media.addAll(Arrays.asList(media));
          return this;
       }

       @Override
       public PromptUserSpec media(MimeType mimeType, URL url) {
          Assert.notNull(mimeType, "mimeType cannot be null");
          Assert.notNull(url, "url cannot be null");
          try {
             this.media.add(Media.builder().mimeType(mimeType).data(url.toURI()).build());
          }
          catch (URISyntaxException e) {
             throw new RuntimeException(e);
          }
          return this;
       }

       @Override
       public PromptUserSpec media(MimeType mimeType, Resource resource) {
          Assert.notNull(mimeType, "mimeType cannot be null");
          Assert.notNull(resource, "resource cannot be null");
          this.media.add(Media.builder().mimeType(mimeType).data(resource).build());
          return this;
       }

       @Override
       public PromptUserSpec text(String text) {
          Assert.hasText(text, "text cannot be null or empty");
          this.text = text;
          return this;
       }

       @Override
       public PromptUserSpec text(Resource text, Charset charset) {
          Assert.notNull(text, "text cannot be null");
          Assert.notNull(charset, "charset cannot be null");
          try {
             this.text(text.getContentAsString(charset));
          }
          catch (IOException e) {
             throw new RuntimeException(e);
          }
          return this;
       }

       @Override
       public PromptUserSpec text(Resource text) {
          Assert.notNull(text, "text cannot be null");
          this.text(text, Charset.defaultCharset());
          return this;
       }

       @Override
       public PromptUserSpec param(String key, Object value) {
          Assert.hasText(key, "key cannot be null or empty");
          Assert.notNull(value, "value cannot be null");
          this.params.put(key, value);
          return this;
       }

       @Override
       public PromptUserSpec params(Map<String, Object> params) {
          Assert.notNull(params, "params cannot be null");
          Assert.noNullElements(params.keySet(), "param keys cannot contain null elements");
          Assert.noNullElements(params.values(), "param values cannot contain null elements");
          this.params.putAll(params);
          return this;
       }

       @Override
       public PromptUserSpec metadata(Map<String, Object> metadata) {
          Assert.notNull(metadata, "metadata cannot be null");
          Assert.noNullElements(metadata.keySet(), "metadata keys cannot contain null elements");
          Assert.noNullElements(metadata.values(), "metadata values cannot contain null elements");
          this.metadata.putAll(metadata);
          return this;
       }

       @Override
       public PromptUserSpec metadata(String key, Object value) {
          Assert.hasText(key, "metadata key cannot be null or empty");
          Assert.notNull(value, "metadata value cannot be null");
          this.metadata.put(key, value);
          return this;
       }

       protected @Nullable String text() {
          return this.text;
       }

       protected Map<String, Object> params() {
          return this.params;
       }

       protected List<Media> media() {
          return this.media;
       }

       protected Map<String, Object> metadata() {
          return this.metadata;
       }

    }

    public static class DefaultPromptSystemSpec implements PromptSystemSpec {

       private final Map<String, Object> params = new HashMap<>();

       private final Map<String, Object> metadata = new HashMap<>();

       private @Nullable String text;

       @Override
       public PromptSystemSpec text(String text) {
          Assert.hasText(text, "text cannot be null or empty");
          this.text = text;
          return this;
       }

       @Override
       public PromptSystemSpec text(Resource text, Charset charset) {
          Assert.notNull(text, "text cannot be null");
          Assert.notNull(charset, "charset cannot be null");
          try {
             this.text(text.getContentAsString(charset));
          }
          catch (IOException e) {
             throw new RuntimeException(e);
          }
          return this;
       }

       @Override
       public PromptSystemSpec text(Resource text) {
          Assert.notNull(text, "text cannot be null");
          this.text(text, Charset.defaultCharset());
          return this;
       }

       @Override
       public PromptSystemSpec param(String key, Object value) {
          Assert.hasText(key, "key cannot be null or empty");
          Assert.notNull(value, "value cannot be null");
          this.params.put(key, value);
          return this;
       }

       @Override
       public PromptSystemSpec params(Map<String, Object> params) {
          Assert.notNull(params, "params cannot be null");
          Assert.noNullElements(params.keySet(), "param keys cannot contain null elements");
          Assert.noNullElements(params.values(), "param values cannot contain null elements");
          this.params.putAll(params);
          return this;
       }

       @Override
       public PromptSystemSpec metadata(Map<String, Object> metadata) {
          Assert.notNull(metadata, "metadata cannot be null");
          Assert.noNullElements(metadata.keySet(), "metadata keys cannot contain null elements");
          Assert.noNullElements(metadata.values(), "metadata values cannot contain null elements");
          this.metadata.putAll(metadata);
          return this;
       }

       @Override
       public PromptSystemSpec metadata(String key, Object value) {
          Assert.hasText(key, "metadata key cannot be null or empty");
          Assert.notNull(value, "metadata value cannot be null");
          this.metadata.put(key, value);
          return this;
       }

       protected @Nullable String text() {
          return this.text;
       }

       protected Map<String, Object> params() {
          return this.params;
       }

       protected Map<String, Object> metadata() {
          return this.metadata;
       }

    }

    public static class DefaultAdvisorSpec implements AdvisorSpec {

       private final List<Advisor> advisors = new ArrayList<>();

       private final Map<String, Object> params = new HashMap<>();

       @Override
       public AdvisorSpec param(String key, Object value) {
          Assert.hasText(key, "key cannot be null or empty");
          Assert.notNull(value, "value cannot be null");
          this.params.put(key, value);
          return this;
       }

       @Override
       public AdvisorSpec params(Map<String, Object> params) {
          Assert.notNull(params, "params cannot be null");
          Assert.noNullElements(params.keySet(), "param keys cannot contain null elements");
          Assert.noNullElements(params.values(), "param values cannot contain null elements");
          this.params.putAll(params);
          return this;
       }

       @Override
       public AdvisorSpec advisors(Advisor... advisors) {
          Assert.notNull(advisors, "advisors cannot be null");
          Assert.noNullElements(advisors, "advisors cannot contain null elements");
          this.advisors.addAll(List.of(advisors));
          return this;
       }

       @Override
       public AdvisorSpec advisors(List<Advisor> advisors) {
          Assert.notNull(advisors, "advisors cannot be null");
          Assert.noNullElements(advisors, "advisors cannot contain null elements");
          this.advisors.addAll(advisors);
          return this;
       }

       public List<Advisor> getAdvisors() {
          return this.advisors;
       }

       public Map<String, Object> getParams() {
          return this.params;
       }

    }

    /**
     * Default implementation of {@link EntityParamSpec}.
     */
    public static class DefaultEntityParamSpec implements EntityParamSpec {

       private boolean enableNative = false;

       private boolean validated = false;

       public boolean isEnableNative() {
          return this.enableNative;
       }

       public boolean isValidated() {
          return this.validated;
       }

       @Override
       public EntityParamSpec useProviderStructuredOutput() {
          this.enableNative = true;
          return this;
       }

       @Override
       public EntityParamSpec validateSchema() {
          this.validated = true;
          return this;
       }

    }

    public static class DefaultCallResponseSpec implements CallResponseSpec {

       private final ChatClientRequest request;

       private final BaseAdvisorChain advisorChain;

       private final ObservationRegistry observationRegistry;

       private final ChatClientObservationConvention observationConvention;

       public DefaultCallResponseSpec(ChatClientRequest chatClientRequest, BaseAdvisorChain advisorChain,
             ObservationRegistry observationRegistry, ChatClientObservationConvention observationConvention) {
          Assert.notNull(chatClientRequest, "chatClientRequest cannot be null");
          Assert.notNull(advisorChain, "advisorChain cannot be null");
          Assert.notNull(observationRegistry, "observationRegistry cannot be null");
          Assert.notNull(observationConvention, "observationConvention cannot be null");

          this.request = chatClientRequest;
          this.advisorChain = advisorChain;
          this.observationRegistry = observationRegistry;
          this.observationConvention = observationConvention;
       }

       @Override
       public <T> ResponseEntity<ChatResponse, T> responseEntity(Class<T> type,
             Consumer<EntityParamSpec> entityParamSpecConsumer) {
          Assert.notNull(type, "type cannot be null");
          Assert.notNull(entityParamSpecConsumer, "entityParamSpecConsumer cannot be null");
          var converter = new BeanOutputConverter<>(type);
          return doResponseEntity(converter, resolveAdvisorChain(entityParamSpecConsumer, converter));
       }

       @Override
       public <T> ResponseEntity<ChatResponse, T> responseEntity(Class<T> type) {
          Assert.notNull(type, "type cannot be null");
          return doResponseEntity(new BeanOutputConverter<>(type));
       }

       @Override
       public <T> ResponseEntity<ChatResponse, T> responseEntity(ParameterizedTypeReference<T> type,
             Consumer<EntityParamSpec> entityParamSpecConsumer) {
          Assert.notNull(type, "type cannot be null");
          Assert.notNull(entityParamSpecConsumer, "entityParamSpecConsumer cannot be null");
          var converter = new BeanOutputConverter<>(type);
          return doResponseEntity(converter, resolveAdvisorChain(entityParamSpecConsumer, converter));
       }

       @Override
       public <T> ResponseEntity<ChatResponse, T> responseEntity(ParameterizedTypeReference<T> type) {
          Assert.notNull(type, "type cannot be null");
          return doResponseEntity(new BeanOutputConverter<>(type));
       }

       @Override
       public <T> ResponseEntity<ChatResponse, T> responseEntity(
             StructuredOutputConverter<T> structuredOutputConverter,
             Consumer<EntityParamSpec> entityParamSpecConsumer) {
          Assert.notNull(structuredOutputConverter, "structuredOutputConverter cannot be null");
          Assert.notNull(entityParamSpecConsumer, "entityParamSpecConsumer cannot be null");
          return doResponseEntity(structuredOutputConverter,
                resolveAdvisorChain(entityParamSpecConsumer, structuredOutputConverter));
       }

       @Override
       public <T> ResponseEntity<ChatResponse, T> responseEntity(
             StructuredOutputConverter<T> structuredOutputConverter) {
          Assert.notNull(structuredOutputConverter, "structuredOutputConverter cannot be null");
          return doResponseEntity(structuredOutputConverter);
       }

       protected <T> ResponseEntity<ChatResponse, T> doResponseEntity(StructuredOutputConverter<T> outputConverter) {
          return this.doResponseEntity(outputConverter, this.advisorChain);
       }

       protected <T> ResponseEntity<ChatResponse, T> doResponseEntity(StructuredOutputConverter<T> outputConverter,
             BaseAdvisorChain advisorChain) {

          Assert.notNull(outputConverter, "structuredOutputConverter cannot be null");
          Assert.notNull(advisorChain, "advisor chain cannot be null");

          this.request.context().put(ChatClientAttributes.OUTPUT_FORMAT.getKey(), outputConverter.getFormat());

          if (Boolean.TRUE
             .equals(this.request.context().get(ChatClientAttributes.STRUCTURED_OUTPUT_NATIVE.getKey()))) {
             this.request.context()
                .put(ChatClientAttributes.STRUCTURED_OUTPUT_SCHEMA.getKey(), outputConverter.getJsonSchema());
          }

          var chatResponse = doGetObservableChatClientResponse(this.request, advisorChain).chatResponse();
          var responseContent = getContentFromChatResponse(chatResponse);
          if (responseContent == null) {
             return new ResponseEntity<>(chatResponse, null);
          }
          T entity = outputConverter.convert(responseContent);
          return new ResponseEntity<>(chatResponse, entity);
       }

       @Override
       public <T> @Nullable T entity(ParameterizedTypeReference<T> type,
             Consumer<EntityParamSpec> entitySpecConsumer) {
          Assert.notNull(type, "type cannot be null");
          Assert.notNull(entitySpecConsumer, "entitySpecConsumer cannot be null");
          var converter = new BeanOutputConverter<>(type);
          return doSingleWithBeanOutputConverter(converter, resolveAdvisorChain(entitySpecConsumer, converter));
       }

       @Override
       public <T> @Nullable T entity(Class<T> type, Consumer<EntityParamSpec> entitySpecConsumer) {
          Assert.notNull(type, "type cannot be null");
          Assert.notNull(entitySpecConsumer, "entitySpecConsumer cannot be null");
          var converter = new BeanOutputConverter<>(type);
          return doSingleWithBeanOutputConverter(converter, resolveAdvisorChain(entitySpecConsumer, converter));
       }

       @Override
       public <T> @Nullable T entity(ParameterizedTypeReference<T> type) {
          Assert.notNull(type, "type cannot be null");
          return doSingleWithBeanOutputConverter(new BeanOutputConverter<>(type));
       }

       @Override
       public <T> @Nullable T entity(StructuredOutputConverter<T> structuredOutputConverter,
             Consumer<EntityParamSpec> entitySpecConsumer) {
          Assert.notNull(structuredOutputConverter, "structuredOutputConverter cannot be null");
          Assert.notNull(entitySpecConsumer, "entitySpecConsumer cannot be null");
          return doSingleWithBeanOutputConverter(structuredOutputConverter,
                resolveAdvisorChain(entitySpecConsumer, structuredOutputConverter));
       }

       @Override
       public <T> @Nullable T entity(StructuredOutputConverter<T> structuredOutputConverter) {
          Assert.notNull(structuredOutputConverter, "structuredOutputConverter cannot be null");
          return doSingleWithBeanOutputConverter(structuredOutputConverter);
       }

       @Override
       public <T> @Nullable T entity(Class<T> type) {
          Assert.notNull(type, "type cannot be null");
          return doSingleWithBeanOutputConverter(new BeanOutputConverter<>(type));
       }

       private BaseAdvisorChain resolveAdvisorChain(Consumer<EntityParamSpec> consumer,
             StructuredOutputConverter<?> converter) {
          var spec = new DefaultEntityParamSpec();
          consumer.accept(spec);
          if (spec.isEnableNative()) {
             this.request.context().put(ChatClientAttributes.STRUCTURED_OUTPUT_NATIVE.getKey(), true);
          }
          if (spec.isValidated()) {
             var validationAdvisor = StructuredOutputValidationAdvisor.builder()
                .outputJsonSchema(converter.getJsonSchema())
                .build();
             return this.advisorChain.mutate().push(validationAdvisor).build();
          }
          return this.advisorChain;
       }

       private <T> @Nullable T doSingleWithBeanOutputConverter(StructuredOutputConverter<T> outputConverter) {
          return doSingleWithBeanOutputConverter(outputConverter, this.advisorChain);
       }

       private <T> @Nullable T doSingleWithBeanOutputConverter(StructuredOutputConverter<T> outputConverter,
             BaseAdvisorChain advisorChain) {

          if (StringUtils.hasText(outputConverter.getFormat())) {
             // Used for default structured output format support, based on prompt
             // instructions.
             this.request.context().put(ChatClientAttributes.OUTPUT_FORMAT.getKey(), outputConverter.getFormat());
          }

          if (Boolean.TRUE
             .equals(this.request.context().get(ChatClientAttributes.STRUCTURED_OUTPUT_NATIVE.getKey()))) {
             // Used for native structured output support, e.g. AI model API should
             // provide structured output support.
             this.request.context()
                .put(ChatClientAttributes.STRUCTURED_OUTPUT_SCHEMA.getKey(), outputConverter.getJsonSchema());

          }

          var chatResponse = doGetObservableChatClientResponse(this.request, advisorChain).chatResponse();

          var stringResponse = getContentFromChatResponse(chatResponse);
          if (stringResponse == null) {
             return null;
          }
          return outputConverter.convert(stringResponse);
       }

       @Override
       public ChatClientResponse chatClientResponse() {
          return doGetObservableChatClientResponse(this.request);
       }

       @Override
       public @Nullable ChatResponse chatResponse() {
          return doGetObservableChatClientResponse(this.request).chatResponse();
       }

       @Override
       public @Nullable String content() {
          ChatResponse chatResponse = doGetObservableChatClientResponse(this.request).chatResponse();
          return getContentFromChatResponse(chatResponse);
       }

       private ChatClientResponse doGetObservableChatClientResponse(ChatClientRequest chatClientRequest) {
          return doGetObservableChatClientResponse(chatClientRequest, this.advisorChain);
       }

       private ChatClientResponse doGetObservableChatClientResponse(ChatClientRequest chatClientRequest,
             BaseAdvisorChain advisorChain) {

          String outputFormat = (String) chatClientRequest.context()
             .getOrDefault(ChatClientAttributes.OUTPUT_FORMAT.getKey(), null);

          ChatClientObservationContext observationContext = ChatClientObservationContext.builder()
             .request(chatClientRequest)
             .advisors(advisorChain.getCallAdvisors())
             .stream(false)
             .format(outputFormat)
             .build();

          var observation = ChatClientObservationDocumentation.AI_CHAT_CLIENT.observation(this.observationConvention,
                DEFAULT_CHAT_CLIENT_OBSERVATION_CONVENTION, () -> observationContext, this.observationRegistry);

          // CHECKSTYLE:OFF
          var chatClientResponse = observation.observe(() -> {
             // Apply the advisor chain that terminates with the ChatModelCallAdvisor.
             var response = advisorChain.nextCall(chatClientRequest);
             observationContext.setResponse(response);
             return response;
          });
          // CHECKSTYLE:ON
          return chatClientResponse != null ? chatClientResponse : ChatClientResponse.builder().build();
       }

       private static @Nullable String getContentFromChatResponse(@Nullable ChatResponse chatResponse) {
          return Optional.ofNullable(chatResponse)
             .map(ChatResponse::getResult)
             .map(Generation::getOutput)
             .map(AbstractMessage::getText)
             .orElse(null);
       }

    }

    public static class DefaultStreamResponseSpec implements StreamResponseSpec {

       private final ChatClientRequest request;

       private final BaseAdvisorChain advisorChain;

       private final ObservationRegistry observationRegistry;

       private final ChatClientObservationConvention observationConvention;

       public DefaultStreamResponseSpec(ChatClientRequest chatClientRequest, BaseAdvisorChain advisorChain,
             ObservationRegistry observationRegistry, ChatClientObservationConvention observationConvention) {
          Assert.notNull(chatClientRequest, "chatClientRequest cannot be null");
          Assert.notNull(advisorChain, "advisorChain cannot be null");
          Assert.notNull(observationRegistry, "observationRegistry cannot be null");
          Assert.notNull(observationConvention, "observationConvention cannot be null");

          this.request = chatClientRequest;
          this.advisorChain = advisorChain;
          this.observationRegistry = observationRegistry;
          this.observationConvention = observationConvention;
       }

       private Flux<ChatClientResponse> doGetObservableFluxChatResponse(ChatClientRequest chatClientRequest) {
          return Flux.deferContextual(contextView -> {

             ChatClientObservationContext observationContext = ChatClientObservationContext.builder()
                .request(chatClientRequest)
                .advisors(this.advisorChain.getStreamAdvisors())
                .stream(true)
                .build();

             Observation observation = ChatClientObservationDocumentation.AI_CHAT_CLIENT.observation(
                   this.observationConvention, DEFAULT_CHAT_CLIENT_OBSERVATION_CONVENTION,
                   () -> observationContext, this.observationRegistry);

             Observation parentObservation = contextView.getOrDefault(ObservationThreadLocalAccessor.KEY, null);
             observation.parentObservation(parentObservation);
             // Briefly make the parent observation current while starting this one, so
             // Micrometer tracing derives the span's parent from the parent
             // observation rather than from whatever scope happens to be open on the
             // current thread (e.g. the servlet HTTP span). This keeps span parenting
             // correct without relying on automatic context propagation.
             try (Observation.Scope ignored = parentObservation != null ? parentObservation.openScope()
                   : Observation.Scope.NOOP) {
                observation.start();
             }

             // @formatter:off
             // Apply the advisor chain that terminates with the ChatModelStreamAdvisor.
             Flux<ChatClientResponse> chatClientResponse = this.advisorChain.nextStream(chatClientRequest)
                   .doOnError(observation::error)
                   .doFinally(s -> observation.stop())
                   .contextWrite(ctx -> ctx.put(ObservationThreadLocalAccessor.KEY, observation));
             // @formatter:on
             return CHAT_CLIENT_MESSAGE_AGGREGATOR.aggregateChatClientResponse(chatClientResponse,
                   observationContext::setResponse);
          });
       }

       @Override
       public Flux<ChatClientResponse> chatClientResponse() {
          return doGetObservableFluxChatResponse(this.request);
       }

       @Override
       @SuppressWarnings("NullAway") // https://github.com/uber/NullAway/issues/1290
       public Flux<ChatResponse> chatResponse() {
          return doGetObservableFluxChatResponse(this.request).mapNotNull(ChatClientResponse::chatResponse);
       }

       @Override
       public Flux<String> content() {
          // @formatter:off
          return chatResponse()
                .map(r -> Optional.ofNullable(r.getResult())
                      .map(Generation::getOutput)
                      .map(AbstractMessage::getText)
                      .orElse(""))
                .filter(StringUtils::hasLength);
          // @formatter:on
       }

    }

    public static class DefaultChatClientRequestSpec implements ChatClientRequestSpec {

       private final ObservationRegistry observationRegistry;

       private final ChatClientObservationConvention chatClientObservationConvention;

       private final @Nullable AdvisorObservationConvention advisorObservationConvention;

       private final ChatModel chatModel;

       private final List<Media> media = new ArrayList<>();

       private final List<ToolCallback> toolCallbacks = new ArrayList<>();

       private final List<ToolCallbackProvider> toolCallbackProviders = new ArrayList<>();

       private final List<Message> messages = new ArrayList<>();

       private final Map<String, Object> userParams = new HashMap<>();

       private final Map<String, Object> userMetadata = new HashMap<>();

       private final Map<String, Object> systemParams = new HashMap<>();

       private final Map<String, Object> systemMetadata = new HashMap<>();

       private final List<Advisor> advisors = new ArrayList<>();

       private final Map<String, Object> advisorParams = new HashMap<>();

       private final Map<String, Object> toolContext = new HashMap<>();

       private TemplateRenderer templateRenderer;

       private @Nullable String userText;

       private @Nullable String systemText;

       private ChatOptions.@Nullable Builder<?> optionsCustomizer;

       private final ToolCallingAdvisor.Builder<?> toolCallingAdvisorBuilder;

       /* copy constructor */
       DefaultChatClientRequestSpec(DefaultChatClientRequestSpec ccr) {
          this(ccr.chatModel, ccr.userText, ccr.userParams, ccr.userMetadata, ccr.systemText, ccr.systemParams,
                ccr.systemMetadata, ccr.toolCallbacks, ccr.toolCallbackProviders, ccr.messages, ccr.media,
                ccr.optionsCustomizer, ccr.advisors, ccr.advisorParams, ccr.observationRegistry,
                ccr.chatClientObservationConvention, ccr.toolContext, ccr.templateRenderer,
                ccr.advisorObservationConvention, ccr.toolCallingAdvisorBuilder);
       }

       public DefaultChatClientRequestSpec(ChatModel chatModel, @Nullable String userText,
             Map<String, Object> userParams, Map<String, Object> userMetadata, @Nullable String systemText,
             Map<String, Object> systemParams, Map<String, Object> systemMetadata, List<ToolCallback> toolCallbacks,
             List<ToolCallbackProvider> toolCallbackProviders, List<Message> messages, List<Media> media,
             ChatOptions.@Nullable Builder<?> customizer, List<Advisor> advisors, Map<String, Object> advisorParams,
             ObservationRegistry observationRegistry,
             @Nullable ChatClientObservationConvention chatClientObservationConvention,
             Map<String, Object> toolContext, @Nullable TemplateRenderer templateRenderer,
             @Nullable AdvisorObservationConvention advisorObservationConvention,
             ToolCallingAdvisor.Builder<?> toolCallingAdvisorBuilder) {

          Assert.notNull(chatModel, "chatModel cannot be null");
          Assert.notNull(userParams, "userParams cannot be null");
          Assert.notNull(userMetadata, "userMetadata cannot be null");
          Assert.notNull(systemParams, "systemParams cannot be null");
          Assert.notNull(systemMetadata, "systemMetadata cannot be null");
          Assert.notNull(toolCallbacks, "toolCallbacks cannot be null");
          Assert.notNull(toolCallbackProviders, "toolCallbackProviders cannot be null");
          Assert.notNull(messages, "messages cannot be null");
          Assert.notNull(media, "media cannot be null");
          Assert.notNull(advisors, "advisors cannot be null");
          Assert.notNull(advisorParams, "advisorParams cannot be null");
          Assert.notNull(observationRegistry, "observationRegistry cannot be null");
          Assert.notNull(toolContext, "toolContext cannot be null");
          Assert.notNull(toolCallingAdvisorBuilder, "toolCallingAdvisorBuilder cannot be null");

          this.chatModel = chatModel;
          this.toolCallingAdvisorBuilder = toolCallingAdvisorBuilder;
          this.optionsCustomizer = customizer != null ? customizer.clone() : null;

          this.userText = userText;
          this.userParams.putAll(userParams);
          this.userMetadata.putAll(userMetadata);

          this.systemText = systemText;
          this.systemParams.putAll(systemParams);
          this.systemMetadata.putAll(systemMetadata);

          this.toolCallbacks.addAll(toolCallbacks);
          this.toolCallbackProviders.addAll(toolCallbackProviders);
          this.messages.addAll(messages);
          this.media.addAll(media);
          this.advisors.addAll(advisors);
          this.advisorParams.putAll(advisorParams);
          this.observationRegistry = observationRegistry;
          this.chatClientObservationConvention = chatClientObservationConvention != null
                ? chatClientObservationConvention : DEFAULT_CHAT_CLIENT_OBSERVATION_CONVENTION;
          this.toolContext.putAll(toolContext);
          this.templateRenderer = templateRenderer != null ? templateRenderer : DEFAULT_TEMPLATE_RENDERER;
          this.advisorObservationConvention = advisorObservationConvention;
       }

       public @Nullable String getUserText() {
          return this.userText;
       }

       public Map<String, Object> getUserParams() {
          return this.userParams;
       }

       public Map<String, Object> getUserMetadata() {
          return this.userMetadata;
       }

       public @Nullable String getSystemText() {
          return this.systemText;
       }

       public Map<String, Object> getSystemParams() {
          return this.systemParams;
       }

       public Map<String, Object> getSystemMetadata() {
          return this.systemMetadata;
       }

       public List<Advisor> getAdvisors() {
          return this.advisors;
       }

       public Map<String, Object> getAdvisorParams() {
          return this.advisorParams;
       }

       public List<Message> getMessages() {
          return this.messages;
       }

       public List<Media> getMedia() {
          return this.media;
       }

       public List<ToolCallback> getToolCallbacks() {
          return this.toolCallbacks;
       }

       public List<ToolCallbackProvider> getToolCallbackProviders() {
          return this.toolCallbackProviders;
       }

       public Map<String, Object> getToolContext() {
          return this.toolContext;
       }

       public TemplateRenderer getTemplateRenderer() {
          return this.templateRenderer;
       }

       /* package */ ChatModel getChatModel() {
          return this.chatModel;
       }

       /* package */ ChatOptions.@Nullable Builder<?> getOptionsCustomizer() {
          return this.optionsCustomizer;
       }

       /**
        * Return a {@link ChatClient.Builder} to create a new {@link ChatClient} whose
        * settings are replicated from this {@link ChatClientRequest}.
        */
       @Override
       public Builder mutate() {
          DefaultChatClientBuilder builder = (DefaultChatClientBuilder) ChatClient
             .builder(this.chatModel, this.observationRegistry, this.chatClientObservationConvention,
                   this.advisorObservationConvention, this.toolCallingAdvisorBuilder)
             .defaultTemplateRenderer(this.templateRenderer)
             .defaultTools(this.toolCallbacks.toArray(new ToolCallback[0]))
             .defaultTools((Object[]) this.toolCallbackProviders.toArray(new ToolCallbackProvider[0]))
             .defaultToolContext(this.toolContext);

          if (!CollectionUtils.isEmpty(this.advisors)) {
             builder.defaultAdvisors(a -> a.advisors(this.advisors).params(this.advisorParams));
          }

          if (StringUtils.hasText(this.userText)) {
             String text = this.userText;
             builder.defaultUser(u -> u.text(text)
                .params(this.userParams)
                .media(this.media.toArray(new Media[0]))
                .metadata(this.userMetadata));
          }

          if (StringUtils.hasText(this.systemText)) {
             String text = this.systemText;
             builder.defaultSystem(s -> s.text(text).params(this.systemParams).metadata(this.systemMetadata));
          }

          if (this.optionsCustomizer != null) {
             builder.defaultOptions(this.optionsCustomizer);
          }

          builder.addMessages(this.messages);

          return builder;
       }

       @Override
       public ChatClientRequestSpec advisors(Consumer<ChatClient.AdvisorSpec> consumer) {
          Assert.notNull(consumer, "consumer cannot be null");
          var advisorSpec = new DefaultAdvisorSpec();
          consumer.accept(advisorSpec);
          this.advisorParams.putAll(advisorSpec.getParams());
          this.advisors.addAll(advisorSpec.getAdvisors());
          return this;
       }

       @Override
       public ChatClientRequestSpec advisors(Advisor... advisors) {
          Assert.notNull(advisors, "advisors cannot be null");
          Assert.noNullElements(advisors, "advisors cannot contain null elements");
          this.advisors.addAll(Arrays.asList(advisors));
          return this;
       }

       @Override
       public ChatClientRequestSpec advisors(List<Advisor> advisors) {
          Assert.notNull(advisors, "advisors cannot be null");
          Assert.noNullElements(advisors, "advisors cannot contain null elements");
          this.advisors.addAll(advisors);
          return this;
       }

       @Override
       public ChatClientRequestSpec messages(Message... messages) {
          Assert.notNull(messages, "messages cannot be null");
          Assert.noNullElements(messages, "messages cannot contain null elements");
          this.messages.addAll(List.of(messages));
          return this;
       }

       @Override
       public ChatClientRequestSpec messages(List<Message> messages) {
          Assert.notNull(messages, "messages cannot be null");
          Assert.noNullElements(messages, "messages cannot contain null elements");
          this.messages.addAll(messages);
          return this;
       }

       @Override
       public <B extends ChatOptions.Builder<?>> ChatClientRequestSpec options(B customizer) {
          Assert.notNull(customizer, "customizer cannot be null");
          this.optionsCustomizer = customizer;
          return this;
       }

       @Override
       public ChatClientRequestSpec toolCallbacks(ToolCallback... toolCallbacks) {
          return tools(toolCallbacks);
       }

       @Override
       public ChatClientRequestSpec toolCallbacks(List<ToolCallback> toolCallbacks) {
          return tools(toolCallbacks);
       }

       @Override
       public ChatClientRequestSpec tools(Object... toolObjects) {
          Assert.notNull(toolObjects, "toolObjects cannot be null");
          Assert.noNullElements(toolObjects, "toolObjects cannot contain null elements");

          List<Object> pojos = new ArrayList<>();
          for (Object toolObject : toolObjects) {
             if (toolObject instanceof ToolCallback toolCallback) {
                this.toolCallbacks.add(toolCallback);
             }
             else if (toolObject instanceof ToolCallbackProvider toolCallbackProvider) {
                this.toolCallbackProviders.add(toolCallbackProvider);
             }
             else if (toolObject instanceof ToolCallback[] callbacks) {
                Assert.noNullElements(callbacks, "toolCallbacks cannot contain null elements");
                this.toolCallbacks.addAll(Arrays.asList(callbacks));
             }
             else if (toolObject instanceof ToolCallbackProvider[] providers) {
                Assert.noNullElements(providers, "toolCallbackProviders cannot contain null elements");
                this.toolCallbackProviders.addAll(Arrays.asList(providers));
             }
             else if (toolObject instanceof Collection<?> collection) {
                Assert.noNullElements(collection, "toolObjects collection cannot contain null elements");
                for (Object element : collection) {
                   if (element instanceof ToolCallback toolCallback) {
                      this.toolCallbacks.add(toolCallback);
                   }
                   else if (element instanceof ToolCallbackProvider toolCallbackProvider) {
                      this.toolCallbackProviders.add(toolCallbackProvider);
                   }
                   else {
                      pojos.add(element);
                   }
                }
             }
             else {
                pojos.add(toolObject);
             }
          }

          if (!pojos.isEmpty()) {
             this.toolCallbacks.addAll(Arrays.asList(ToolCallbacks.from(pojos.toArray())));
          }

          return this;
       }

       @Override
       public ChatClientRequestSpec toolCallbacks(ToolCallbackProvider... toolCallbackProviders) {
          return tools(toolCallbackProviders);
       }

       @Override
       public ChatClientRequestSpec toolContext(Map<String, Object> toolContext) {
          Assert.notNull(toolContext, "context cannot be null");
          Assert.noNullElements(toolContext.keySet(), "context keys cannot contain null elements");
          Assert.noNullElements(toolContext.values(), "context values cannot contain null elements");
          toolContext.keySet().forEach(key -> Assert.hasText(key, "context key cannot be null or empty"));
          this.toolContext.putAll(toolContext);
          return this;
       }

       @Override
       public ChatClientRequestSpec system(String text) {
          Assert.hasText(text, "text cannot be null or empty");
          this.systemText = text;
          return this;
       }

       @Override
       public ChatClientRequestSpec system(Resource text, Charset charset) {
          Assert.notNull(text, "text cannot be null");
          Assert.notNull(charset, "charset cannot be null");

          try {
             this.systemText = text.getContentAsString(charset);
          }
          catch (IOException e) {
             throw new RuntimeException(e);
          }
          return this;
       }

       @Override
       public ChatClientRequestSpec system(Resource text) {
          Assert.notNull(text, "text cannot be null");
          return this.system(text, Charset.defaultCharset());
       }

       @Override
       public ChatClientRequestSpec system(Consumer<PromptSystemSpec> consumer) {
          Assert.notNull(consumer, "consumer cannot be null");

          var systemSpec = new DefaultPromptSystemSpec();
          consumer.accept(systemSpec);
          this.systemText = StringUtils.hasText(systemSpec.text()) ? systemSpec.text() : this.systemText;
          this.systemParams.putAll(systemSpec.params());
          this.systemMetadata.putAll(systemSpec.metadata());
          return this;
       }

       @Override
       public ChatClientRequestSpec user(String text) {
          Assert.hasText(text, "text cannot be null or empty");
          this.userText = text;
          return this;
       }

       @Override
       public ChatClientRequestSpec user(Resource text, Charset charset) {
          Assert.notNull(text, "text cannot be null");
          Assert.notNull(charset, "charset cannot be null");

          try {
             this.userText = text.getContentAsString(charset);
          }
          catch (IOException e) {
             throw new RuntimeException(e);
          }
          return this;
       }

       @Override
       public ChatClientRequestSpec user(Resource text) {
          Assert.notNull(text, "text cannot be null");
          return this.user(text, Charset.defaultCharset());
       }

       @Override
       public ChatClientRequestSpec user(Consumer<PromptUserSpec> consumer) {
          Assert.notNull(consumer, "consumer cannot be null");

          var us = new DefaultPromptUserSpec();
          consumer.accept(us);
          this.userText = StringUtils.hasText(us.text()) ? us.text() : this.userText;
          this.userParams.putAll(us.params());
          this.media.addAll(us.media());
          this.userMetadata.putAll(us.metadata());
          return this;
       }

       @Override
       public ChatClientRequestSpec templateRenderer(TemplateRenderer templateRenderer) {
          Assert.notNull(templateRenderer, "templateRenderer cannot be null");
          this.templateRenderer = templateRenderer;
          return this;
       }

       @Override
       public CallResponseSpec call() {
          BaseAdvisorChain advisorChain = buildAdvisorChain();
          return new DefaultCallResponseSpec(DefaultChatClientUtils.toChatClientRequest(this), advisorChain,
                this.observationRegistry, this.chatClientObservationConvention);
       }

       @Override
       public StreamResponseSpec stream() {
          BaseAdvisorChain advisorChain = buildAdvisorChain();
          return new DefaultStreamResponseSpec(DefaultChatClientUtils.toChatClientRequest(this), advisorChain,
                this.observationRegistry, this.chatClientObservationConvention);
       }

       private BaseAdvisorChain buildAdvisorChain() {
          autoRegisterToolCallingAdvisor();
          validateSingleToolAdvisor();

          // At the stack bottom add the model call advisors.
          // They play the role of the last advisors in the advisor chain.
          List<Advisor> chain = new ArrayList<>(this.advisors);
          chain.add(ChatModelCallAdvisor.builder().chatModel(this.chatModel).build());
          chain.add(ChatModelStreamAdvisor.builder().chatModel(this.chatModel).build());

          return DefaultAroundAdvisorChain.builder(this.observationRegistry)
             .observationConvention(this.advisorObservationConvention)
             .pushAll(chain)
             .build();
       }

       /**
        * Auto-registers a {@link ToolCallingAdvisor} unless auto-registration is
        * disabled or a {@link ToolAdvisor} is already present in the chain. The advisor
        * is always registered so that tools injected dynamically at runtime (e.g. by
        * another advisor) are handled correctly even when no static tools are configured
        * on the call.
        * <p>
        * Disables the advisor's internal conversation history when a
        * {@link MemoryAdvisor} with a higher order (i.e. downstream in the request
        * direction) is already registered, since that memory advisor will handle history
        * for every tool-call iteration.
        */
       private void autoRegisterToolCallingAdvisor() {

          boolean autoRegisterDisabled = Boolean.FALSE
             .equals(this.advisorParams.get(ChatClientAttributes.TOOL_CALLING_ADVISOR_AUTO_REGISTER.getKey()));
          if (autoRegisterDisabled) {
             return;
          }

          boolean hasToolCallingAdvisor = this.advisors.stream().anyMatch(a -> a instanceof ToolAdvisor);
          if (hasToolCallingAdvisor) {
             return;
          }

          int configuredOrder = this.toolCallingAdvisorBuilder.getAdvisorOrder();

          boolean hasDownstreamMemoryAdvisor = this.advisors.stream()
             .anyMatch(a -> a instanceof MemoryAdvisor && a.getOrder() > configuredOrder);

          this.advisors.add(this.toolCallingAdvisorBuilder.copy()
             .conversationHistoryEnabled(!hasDownstreamMemoryAdvisor)
             .build());
       }

       private void validateSingleToolAdvisor() {
          List<Advisor> toolAdvisors = this.advisors.stream().filter(a -> a instanceof ToolAdvisor).toList();
          if (toolAdvisors.size() > 1) {
             String names = String.join(", ",
                   toolAdvisors.stream().map(a -> a.getName() + " (order=" + a.getOrder() + ")").toList());
             throw new IllegalStateException("At most one ToolAdvisor is allowed in the advisor chain, but found "
                   + toolAdvisors.size() + ": [" + names + "]");
          }
       }

    }

}
```



