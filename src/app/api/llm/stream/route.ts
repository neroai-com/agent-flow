import { NextRequest } from "next/server";

interface StreamRequest {
  model: string;
  systemPrompt: string;
  messages: { role: "user" | "assistant"; content: string }[];
  temperature?: number;
  maxTokens?: number;
  topP?: number;
}

export async function POST(req: NextRequest) {
  try {
    const body: StreamRequest = await req.json();
    const { model, systemPrompt, messages, temperature = 0.7, maxTokens = 4096, topP = 1 } = body;
    const provider = getProvider(model);

    if (provider === "anthropic") return streamAnthropic(stripPrefix(model), systemPrompt, messages, temperature, maxTokens, topP);
    if (provider === "openai") return streamOpenAI(stripPrefix(model), systemPrompt, messages, temperature, maxTokens, topP);

    return new Response(JSON.stringify({ error: `Unsupported provider for: ${model}` }), { status: 400, headers: { "Content-Type": "application/json" } });
  } catch (error) {
    return new Response(JSON.stringify({ error: `Server error: ${error instanceof Error ? error.message : "Unknown"}` }), { status: 500, headers: { "Content-Type": "application/json" } });
  }
}

function getProvider(model: string): string {
  if (model.includes("claude") || model.startsWith("anthropic/")) return "anthropic";
  if (model.includes("gpt") || model.startsWith("openai/") || model.startsWith("o")) return "openai";
  return "unknown";
}

function stripPrefix(model: string): string {
  return model.replace(/^(openai|anthropic|gemini|google)\//, "");
}

async function streamAnthropic(model: string, systemPrompt: string, messages: { role: string; content: string }[], temperature: number, maxTokens: number, topP: number) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return new Response(JSON.stringify({ error: "ANTHROPIC_API_KEY not set" }), { status: 500 });

  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-api-key": apiKey, "anthropic-version": "2023-06-01" },
    body: JSON.stringify({ model, max_tokens: maxTokens, temperature, top_p: topP, system: systemPrompt, messages, stream: true }),
  });
  if (!response.ok) return new Response(JSON.stringify({ error: `Anthropic error: ${await response.text()}` }), { status: response.status });

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const reader = response.body!.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() || "";
          for (const line of lines) {
            if (!line.startsWith("data: ")) continue;
            const data = line.slice(6).trim();
            if (data === "[DONE]") continue;
            try {
              const parsed = JSON.parse(data);
              if (parsed.type === "content_block_delta" && parsed.delta?.text)
                controller.enqueue(encoder.encode(`data: ${JSON.stringify({ text: parsed.delta.text })}\n\n`));
              if (parsed.type === "message_stop")
                controller.enqueue(encoder.encode(`data: ${JSON.stringify({ done: true })}\n\n`));
            } catch { /* skip */ }
          }
        }
      } finally { controller.close(); }
    },
  });

  return new Response(stream, { headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-cache", Connection: "keep-alive" } });
}

async function streamOpenAI(model: string, systemPrompt: string, messages: { role: string; content: string }[], temperature: number, maxTokens: number, topP: number) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return new Response(JSON.stringify({ error: "OPENAI_API_KEY not set" }), { status: 500 });

  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({ model, max_tokens: maxTokens, temperature, top_p: topP, messages: [{ role: "system", content: systemPrompt }, ...messages], stream: true }),
  });
  if (!response.ok) return new Response(JSON.stringify({ error: `OpenAI error: ${await response.text()}` }), { status: response.status });

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const reader = response.body!.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() || "";
          for (const line of lines) {
            if (!line.startsWith("data: ")) continue;
            const data = line.slice(6).trim();
            if (data === "[DONE]") { controller.enqueue(encoder.encode(`data: ${JSON.stringify({ done: true })}\n\n`)); continue; }
            try {
              const parsed = JSON.parse(data);
              const delta = parsed.choices?.[0]?.delta?.content;
              if (delta) controller.enqueue(encoder.encode(`data: ${JSON.stringify({ text: delta })}\n\n`));
            } catch { /* skip */ }
          }
        }
      } finally { controller.close(); }
    },
  });

  return new Response(stream, { headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-cache", Connection: "keep-alive" } });
}
