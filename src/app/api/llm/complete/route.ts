import { NextRequest, NextResponse } from "next/server";
import { runAgent, type LiteLLMConfig } from "@/lib/litellm";

interface CompletionRequest {
  model: string;
  systemPrompt: string;
  userMessage: string;
  temperature?: number;
  maxTokens?: number;
  topP?: number;
  context?: string;
  litellm?: LiteLLMConfig;
}

export async function POST(req: NextRequest) {
  try {
    const body: CompletionRequest = await req.json();
    const { model, systemPrompt, userMessage, temperature = 0.7, maxTokens = 4096, topP = 1, context } = body;

    // Use LiteLLM proxy if configured, otherwise fall back to direct provider APIs
    const litellmConfig = body.litellm || {
      baseUrl: process.env.LITELLM_BASE_URL || "https://api.openai.com/v1",
      apiKey: process.env.LITELLM_API_KEY || process.env.OPENAI_API_KEY || "",
    };

    // If model uses litellm prefix format (e.g. "anthropic/claude-..."), use LiteLLM
    if (litellmConfig.baseUrl && litellmConfig.apiKey) {
      const result = await runAgent({
        config: { model, systemPrompt, temperature, maxTokens, topP },
        userMessage,
        context,
        litellm: litellmConfig,
      });
      return NextResponse.json({
        text: result.content,
        tokens: result.usage.totalTokens,
        model: result.model,
        latencyMs: result.latencyMs,
      });
    }

    // Fallback: direct provider routing for env-key-based setups
    const provider = getProvider(model);
    if (provider === "anthropic") return anthropicComplete(model, systemPrompt, userMessage, temperature, maxTokens, topP);
    if (provider === "openai") return openaiComplete(model, systemPrompt, userMessage, temperature, maxTokens, topP);
    if (provider === "google") return googleComplete(model, systemPrompt, userMessage, temperature, maxTokens, topP);

    return NextResponse.json({ error: `Unsupported model: ${model}` }, { status: 400 });
  } catch (error) {
    return NextResponse.json({ error: `Server error: ${error instanceof Error ? error.message : "Unknown"}` }, { status: 500 });
  }
}

function getProvider(model: string): string {
  if (model.includes("claude") || model.startsWith("anthropic/")) return "anthropic";
  if (model.includes("gpt") || model.startsWith("openai/") || model.startsWith("o")) return "openai";
  if (model.includes("gemini") || model.startsWith("gemini/")) return "google";
  return "unknown";
}

function stripPrefix(model: string): string {
  return model.replace(/^(openai|anthropic|gemini|google)\//, "");
}

async function anthropicComplete(model: string, systemPrompt: string, userMessage: string, temperature: number, maxTokens: number, topP: number) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return NextResponse.json({ error: "ANTHROPIC_API_KEY not set" }, { status: 500 });

  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-api-key": apiKey, "anthropic-version": "2023-06-01" },
    body: JSON.stringify({ model: stripPrefix(model), max_tokens: maxTokens, temperature, top_p: topP, system: systemPrompt, messages: [{ role: "user", content: userMessage }] }),
  });
  if (!res.ok) return NextResponse.json({ error: `Anthropic error: ${await res.text()}` }, { status: res.status });
  const data = await res.json();
  return NextResponse.json({ text: data.content?.[0]?.text || "", tokens: (data.usage?.input_tokens || 0) + (data.usage?.output_tokens || 0), model });
}

async function openaiComplete(model: string, systemPrompt: string, userMessage: string, temperature: number, maxTokens: number, topP: number) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return NextResponse.json({ error: "OPENAI_API_KEY not set" }, { status: 500 });

  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({ model: stripPrefix(model), max_tokens: maxTokens, temperature, top_p: topP, messages: [{ role: "system", content: systemPrompt }, { role: "user", content: userMessage }] }),
  });
  if (!res.ok) return NextResponse.json({ error: `OpenAI error: ${await res.text()}` }, { status: res.status });
  const data = await res.json();
  return NextResponse.json({ text: data.choices?.[0]?.message?.content || "", tokens: data.usage?.total_tokens || 0, model });
}

async function googleComplete(model: string, systemPrompt: string, userMessage: string, temperature: number, maxTokens: number, topP: number) {
  const apiKey = process.env.GOOGLE_API_KEY;
  if (!apiKey) return NextResponse.json({ error: "GOOGLE_API_KEY not set" }, { status: 500 });

  const gm = stripPrefix(model);
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${gm}:generateContent?key=${apiKey}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ system_instruction: { parts: [{ text: systemPrompt }] }, contents: [{ parts: [{ text: userMessage }] }], generationConfig: { temperature, maxOutputTokens: maxTokens, topP } }),
  });
  if (!res.ok) return NextResponse.json({ error: `Google error: ${await res.text()}` }, { status: res.status });
  const data = await res.json();
  return NextResponse.json({ text: data.candidates?.[0]?.content?.parts?.[0]?.text || "", tokens: data.usageMetadata?.totalTokenCount || 0, model });
}
