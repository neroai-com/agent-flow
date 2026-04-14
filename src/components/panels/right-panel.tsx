"use client";

import React from "react";
import { X } from "lucide-react";
import { useCanvasStore } from "@/store/canvas-store";
import { AVAILABLE_MODELS, type AgentNodeData, type CanvasNodeData, type QualityGateNodeData, type LoopControllerNodeData } from "@/types/canvas";
import { cn } from "@/lib/utils";

export function RightPanel() {
  const selectedNodeId = useCanvasStore((s) => s.selectedNodeId);
  const nodes = useCanvasStore((s) => s.nodes);
  const updateNodeData = useCanvasStore((s) => s.updateNodeData);
  const removeNode = useCanvasStore((s) => s.removeNode);
  const selectNode = useCanvasStore((s) => s.selectNode);

  const node = nodes.find((n) => n.id === selectedNodeId);
  if (!node) return (
    <div className="w-72 bg-card border-l border-border flex items-center justify-center">
      <p className="text-sm text-muted-foreground">Select a node to configure</p>
    </div>
  );

  const data = node.data;

  const update = (patch: Partial<CanvasNodeData>) => {
    if (selectedNodeId) updateNodeData(selectedNodeId, patch);
  };

  return (
    <div className="w-72 bg-card border-l border-border flex flex-col h-full overflow-hidden">
      <div className="flex items-center justify-between px-3 py-2 border-b border-border">
        <h3 className="text-sm font-semibold">Node Config</h3>
        <button onClick={() => selectNode(null)} className="p-1 hover:bg-secondary rounded">
          <X size={14} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {/* Label */}
        <Field label="Label">
          <input
            value={data.label}
            onChange={(e) => update({ label: e.target.value })}
            className="w-full px-2 py-1.5 text-sm bg-secondary rounded border border-border focus:border-[var(--node-agent)] focus:outline-none"
          />
        </Field>

        {/* Agent-specific config */}
        {data.type === "agent" && (
          <>
            <Field label="Model">
              <select
                value={(data as AgentNodeData).model}
                onChange={(e) => update({ model: e.target.value } as Partial<AgentNodeData>)}
                className="w-full px-2 py-1.5 text-sm bg-secondary rounded border border-border focus:outline-none"
              >
                {AVAILABLE_MODELS.map((m) => (
                  <option key={m.id} value={m.id}>{m.label} ({m.provider})</option>
                ))}
              </select>
            </Field>

            <Field label="System Prompt">
              <textarea
                value={(data as AgentNodeData).systemPrompt}
                onChange={(e) => update({ systemPrompt: e.target.value } as Partial<AgentNodeData>)}
                rows={4}
                className="w-full px-2 py-1.5 text-sm bg-secondary rounded border border-border focus:border-[var(--node-agent)] focus:outline-none resize-none"
              />
            </Field>

            <Field label={`Temperature: ${(data as AgentNodeData).temperature}`}>
              <input
                type="range"
                min={0}
                max={2}
                step={0.05}
                value={(data as AgentNodeData).temperature}
                onChange={(e) => update({ temperature: parseFloat(e.target.value) } as Partial<AgentNodeData>)}
                className="w-full accent-[var(--node-agent)]"
              />
            </Field>

            <Field label="Max Tokens">
              <input
                type="number"
                value={(data as AgentNodeData).maxTokens}
                onChange={(e) => update({ maxTokens: parseInt(e.target.value) || 4096 } as Partial<AgentNodeData>)}
                className="w-full px-2 py-1.5 text-sm bg-secondary rounded border border-border focus:outline-none"
              />
            </Field>
          </>
        )}

        {/* Quality Gate config */}
        {data.type === "quality-gate" && (
          <>
            <Field label="Criteria">
              <textarea
                value={(data as QualityGateNodeData).criteria}
                onChange={(e) => update({ criteria: e.target.value } as Partial<QualityGateNodeData>)}
                rows={3}
                className="w-full px-2 py-1.5 text-sm bg-secondary rounded border border-border focus:outline-none resize-none"
              />
            </Field>
            <Field label="Evaluation Mode">
              <select
                value={(data as QualityGateNodeData).evaluationMode}
                onChange={(e) => update({ evaluationMode: e.target.value as "llm" | "rule" | "manual" } as Partial<QualityGateNodeData>)}
                className="w-full px-2 py-1.5 text-sm bg-secondary rounded border border-border focus:outline-none"
              >
                <option value="llm">LLM Evaluation</option>
                <option value="rule">Rule-based</option>
                <option value="manual">Manual</option>
              </select>
            </Field>
          </>
        )}

        {/* Loop Controller config */}
        {data.type === "loop-controller" && (
          <>
            <Field label="Max Iterations">
              <input
                type="number"
                value={(data as LoopControllerNodeData).maxIterations}
                onChange={(e) => update({ maxIterations: parseInt(e.target.value) || 5 } as Partial<LoopControllerNodeData>)}
                className="w-full px-2 py-1.5 text-sm bg-secondary rounded border border-border focus:outline-none"
              />
            </Field>
            <Field label="Break Condition">
              <input
                value={(data as LoopControllerNodeData).breakCondition}
                onChange={(e) => update({ breakCondition: e.target.value } as Partial<LoopControllerNodeData>)}
                placeholder="Text to match for break..."
                className="w-full px-2 py-1.5 text-sm bg-secondary rounded border border-border focus:outline-none"
              />
            </Field>
          </>
        )}

        {/* Context node content */}
        {["url", "pdf", "image", "video", "file", "text"].includes(data.type) && (
          <Field label={data.type === "url" ? "URL" : "Content"}>
            <textarea
              value={data.type === "url" ? (data as { url?: string }).url || "" : (data as { content?: string }).content || ""}
              onChange={(e) => {
                if (data.type === "url") update({ url: e.target.value, output: e.target.value } as Partial<CanvasNodeData>);
                else update({ content: e.target.value, output: e.target.value } as Partial<CanvasNodeData>);
              }}
              rows={4}
              className="w-full px-2 py-1.5 text-sm bg-secondary rounded border border-border focus:outline-none resize-none"
            />
          </Field>
        )}

        {/* Output preview */}
        {data.output && (
          <Field label="Output">
            <div className="p-2 bg-secondary/50 rounded text-xs text-muted-foreground max-h-40 overflow-y-auto whitespace-pre-wrap">
              {data.output.slice(0, 500)}{data.output.length > 500 ? "..." : ""}
            </div>
          </Field>
        )}

        {/* Delete */}
        <button
          onClick={() => { removeNode(node.id); selectNode(null); }}
          className="w-full py-1.5 text-sm text-destructive border border-destructive/30 rounded hover:bg-destructive/10 transition-colors"
        >
          Delete Node
        </button>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <label className="text-xs font-medium text-muted-foreground">{label}</label>
      {children}
    </div>
  );
}
