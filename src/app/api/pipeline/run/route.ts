import { NextRequest, NextResponse } from "next/server";
import { runAgent, type LiteLLMConfig } from "@/lib/litellm";

interface PipelineRunRequest {
  nodes: {
    id: string;
    agentId: string;
    config: {
      model?: string;
      systemPrompt?: string;
      temperature?: number;
      maxTokens?: number;
      [key: string]: unknown;
    };
  }[];
  connections: { fromNodeId: string; toNodeId: string }[];
  litellm: LiteLLMConfig;
  initialInputs?: Record<string, string>;
}

function topoSort(nodeIds: string[], connections: { fromNodeId: string; toNodeId: string }[]): string[] {
  const inDeg: Record<string, number> = {};
  const adj: Record<string, string[]> = {};
  for (const id of nodeIds) { inDeg[id] = 0; adj[id] = []; }
  for (const c of connections) { adj[c.fromNodeId]?.push(c.toNodeId); inDeg[c.toNodeId] = (inDeg[c.toNodeId] ?? 0) + 1; }
  const queue = nodeIds.filter((id) => inDeg[id] === 0);
  const sorted: string[] = [];
  while (queue.length) {
    const id = queue.shift()!;
    sorted.push(id);
    for (const next of adj[id]) { inDeg[next]--; if (inDeg[next] === 0) queue.push(next); }
  }
  if (sorted.length !== nodeIds.length) throw new Error("Pipeline has a cycle");
  return sorted;
}

export async function POST(req: NextRequest) {
  try {
    const body: PipelineRunRequest = await req.json();
    const { nodes, connections, litellm, initialInputs = {} } = body;

    const nodeMap = new Map(nodes.map((n) => [n.id, n]));
    const order = topoSort(nodes.map((n) => n.id), connections);
    const outputs: Record<string, string> = { ...initialInputs };
    const results: Record<string, { content: string; model: string; tokens: number; latencyMs: number; status: string }> = {};

    for (const nodeId of order) {
      const node = nodeMap.get(nodeId)!;
      const upstreamIds = connections.filter((c) => c.toNodeId === nodeId).map((c) => c.fromNodeId);
      const context = upstreamIds.map((id) => outputs[id]).filter(Boolean).join("\n\n---\n\n");

      try {
        const result = await runAgent({
          config: {
            model: (node.config.model as string) || "openai/gpt-4o-mini",
            systemPrompt: (node.config.systemPrompt as string) || "You are a helpful AI assistant.",
            temperature: (node.config.temperature as number) || 0.7,
            maxTokens: (node.config.maxTokens as number) || 4096,
          },
          userMessage: initialInputs[nodeId] || "Execute your task based on the pipeline context.",
          context: context || undefined,
          litellm,
        });
        outputs[nodeId] = result.content;
        results[nodeId] = { content: result.content, model: result.model, tokens: result.usage.totalTokens, latencyMs: result.latencyMs, status: "success" };
      } catch (error) {
        const msg = error instanceof Error ? error.message : "Unknown error";
        outputs[nodeId] = `Error: ${msg}`;
        results[nodeId] = { content: msg, model: "error", tokens: 0, latencyMs: 0, status: "error" };
      }
    }

    return NextResponse.json({ results, outputs });
  } catch (error) {
    return NextResponse.json({ error: `Pipeline error: ${error instanceof Error ? error.message : "Unknown"}` }, { status: 500 });
  }
}

export const maxDuration = 120;
