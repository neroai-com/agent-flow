"use client";

import React, { memo } from "react";
import { Handle, Position, type NodeProps } from "reactflow";
import { RefreshCw, Loader2 } from "lucide-react";
import type { LoopControllerNodeData } from "@/types/canvas";
import { useCanvasStore } from "@/store/canvas-store";
import { cn } from "@/lib/utils";

function LoopNodeComponent({ id, data, selected }: NodeProps<LoopControllerNodeData>) {
  const selectNode = useCanvasStore((s) => s.selectNode);

  const statusStyles: Record<string, string> = {
    idle: "bg-muted-foreground/30",
    running: "bg-[var(--node-running)] animate-pulse",
    success: "bg-[var(--node-success)]",
    error: "bg-[var(--node-error)]",
  };

  return (
    <div
      className={cn(
        "min-w-[200px] max-w-[240px] rounded-xl border bg-card transition-all duration-200 cursor-pointer",
        selected ? "border-[var(--node-logic)] shadow-lg shadow-[var(--node-logic)]/20" : "border-border hover:border-[var(--node-logic)]/50",
        data.status === "running" && "animate-pulse-glow",
      )}
      onClick={() => selectNode(id)}
    >
      <Handle type="target" position={Position.Left} className="!w-3 !h-3 !bg-[var(--node-logic)] !border-card" />

      <div className="flex items-center gap-2 px-3 py-2 border-b border-border/50">
        <div className={cn("w-2 h-2 rounded-full shrink-0", statusStyles[data.status])} />
        <RefreshCw size={14} className="text-[var(--node-logic)]" />
        <span className="text-sm font-medium truncate">{data.label}</span>
        {data.status === "running" && <Loader2 size={14} className="text-[var(--node-running)] animate-spin" />}
      </div>

      <div className="px-3 py-2 space-y-1">
        <div className="flex items-center justify-between text-xs">
          <span className="text-muted-foreground">Iteration</span>
          <span className="font-mono text-foreground">{data.currentIteration} / {data.maxIterations}</span>
        </div>
        {data.isBroken && (
          <span className="text-[10px] text-[var(--node-error)] font-medium">Loop broken</span>
        )}
      </div>

      <Handle type="source" position={Position.Right} className="!w-3 !h-3 !bg-[var(--node-logic)] !border-card" />
    </div>
  );
}

export const LoopNode = memo(LoopNodeComponent);
