"use client";

import React, { memo } from "react";
import { Handle, Position, type NodeProps } from "reactflow";
import { Bot, Crown, MessageSquare, Loader2 } from "lucide-react";
import type { AgentNodeData } from "@/types/canvas";
import { useCanvasStore } from "@/store/canvas-store";
import { cn } from "@/lib/utils";

function AgentNodeComponent({ id, data, selected }: NodeProps<AgentNodeData>) {
  const selectNode = useCanvasStore((s) => s.selectNode);
  const setAgentChatNodeId = useCanvasStore((s) => s.setAgentChatNodeId);
  const isMother = data.label === "Mother";
  const Icon = isMother ? Crown : Bot;
  const msgCount = (data.messages || []).filter((m) => m.role === "assistant").length;
  const lastMsg = [...(data.messages || [])].reverse().find((m) => m.role === "assistant");

  const statusStyles: Record<string, string> = {
    idle: "bg-muted-foreground/30",
    running: "bg-[var(--node-running)] animate-pulse",
    success: "bg-[var(--node-success)]",
    error: "bg-[var(--node-error)]",
  };

  return (
    <div
      className={cn(
        "min-w-[220px] max-w-[280px] rounded-xl border bg-card transition-all duration-200 cursor-pointer",
        selected ? "border-[var(--node-agent)] shadow-lg shadow-[var(--node-agent)]/20 ring-1 ring-[var(--node-agent)]/30" : "border-border hover:border-[var(--node-agent)]/50",
        isMother && "bg-gradient-to-br from-card to-[var(--node-agent)]/5",
      )}
      onClick={() => { selectNode(id); setAgentChatNodeId(id); }}
    >
      <Handle type="target" position={Position.Left} className="!w-3 !h-3 !bg-[var(--node-agent)] !border-card" />

      <div className="flex items-center gap-2 px-3 py-2 border-b border-border/50">
        <div className={cn("w-2 h-2 rounded-full shrink-0", statusStyles[data.status])} />
        <Icon size={14} className={isMother ? "text-[var(--node-agent)]" : "text-muted-foreground"} />
        <span className="text-sm font-medium truncate flex-1">{data.label}</span>
        {data.status === "running" ? (
          <Loader2 size={14} className="text-[var(--node-running)] animate-spin" />
        ) : msgCount > 0 ? (
          <div className="flex items-center gap-1 text-muted-foreground">
            <MessageSquare size={10} />
            <span className="text-[10px]">{msgCount}</span>
          </div>
        ) : null}
      </div>

      <div className="px-3 py-2 space-y-1.5">
        <div className="flex items-center gap-1.5">
          <span className="text-[10px] text-muted-foreground bg-secondary px-1.5 py-0.5 rounded font-mono">
            {data.model?.split("/").pop() || "No model"}
          </span>
          {data.temperature !== 0.7 && (
            <span className="text-[10px] text-muted-foreground/50">t={data.temperature}</span>
          )}
        </div>

        {lastMsg ? (
          <div className="p-2 bg-secondary/50 rounded-lg border border-border/30">
            <div className="flex items-center gap-1 mb-1">
              <Bot size={9} className="text-[var(--node-agent)]" />
              <span className="text-[9px] text-[var(--node-agent)] font-medium">Latest</span>
            </div>
            <p className="text-xs text-card-foreground/70 leading-relaxed line-clamp-3">
              {lastMsg.content.slice(0, 120)}{lastMsg.content.length > 120 ? "..." : ""}
            </p>
          </div>
        ) : (
          <p className="text-xs text-muted-foreground/50 truncate leading-relaxed">
            {data.systemPrompt?.slice(0, 80)}{(data.systemPrompt?.length || 0) > 80 ? "..." : ""}
          </p>
        )}
      </div>

      <Handle type="source" position={Position.Right} className="!w-3 !h-3 !bg-[var(--node-agent)] !border-card" />
    </div>
  );
}

export const AgentNode = memo(AgentNodeComponent);
