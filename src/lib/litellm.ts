/**
 * LiteLLM Integration — unified model routing layer.
 *
 * Uses the OpenAI SDK pointed at a LiteLLM proxy that routes to 100+ providers.
 * Falls back to direct provider APIs when no proxy is configured.
 */

import OpenAI from "openai";

export interface LiteLLMConfig {
  baseUrl: string;
  apiKey: string;
}

export function createLiteLLMClient(config: LiteLLMConfig): OpenAI {
  return new OpenAI({ baseURL: config.baseUrl, apiKey: config.apiKey });
}

export interface AgentRunConfig {
  model: string;
  systemPrompt: string;
  temperature: number;
  maxTokens: number;
  topP?: number;
  jsonMode?: boolean;
}

export interface AgentRunInput {
  config: AgentRunConfig;
  userMessage: string;
  context?: string;
  litellm: LiteLLMConfig;
}

export interface AgentRunOutput {
  content: string;
  model: string;
  usage: { promptTokens: number; completionTokens: number; totalTokens: number };
  finishReason: string;
  latencyMs: number;
}

export async function runAgent(input: AgentRunInput): Promise<AgentRunOutput> {
  const client = createLiteLLMClient(input.litellm);
  const start = Date.now();

  const messages: OpenAI.ChatCompletionMessageParam[] = [];
  if (input.config.systemPrompt) messages.push({ role: "system", content: input.config.systemPrompt });
  if (input.context) messages.push({ role: "user", content: `[Previous agent output]:\n${input.context}` });
  messages.push({ role: "user", content: input.userMessage });

  const response = await client.chat.completions.create({
    model: input.config.model,
    messages,
    temperature: input.config.temperature,
    max_tokens: input.config.maxTokens,
    top_p: input.config.topP,
    ...(input.config.jsonMode ? { response_format: { type: "json_object" as const } } : {}),
  });

  const choice = response.choices[0];
  return {
    content: choice.message.content ?? "",
    model: response.model,
    usage: {
      promptTokens: response.usage?.prompt_tokens ?? 0,
      completionTokens: response.usage?.completion_tokens ?? 0,
      totalTokens: response.usage?.total_tokens ?? 0,
    },
    finishReason: choice.finish_reason ?? "unknown",
    latencyMs: Date.now() - start,
  };
}
