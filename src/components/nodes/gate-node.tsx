"use client";

import React, { memo } from "react";
import { Handle, Position, type NodeProps } from "reactflow";
import { ShieldCheck, GitBranch, Merge, Loader2 } from "lucide-react";
import type { CanvasNodeData } from "@/types/canvas";
import { useCanvasStore } from "@/store/canvas-store";
import { cn } from "@/lib/utils";

const ICONS: Record<string, typeof ShieldCheck> = { "quality-gate": ShieldCheck, router: GitBranch, merger: Merge };

function GateNodeComponent({ id, data, selected }: NodeProps<CanvasNodeData>) {
  const selectNode = useCanvasStore((s) => s.selectNode);
  const Icon = ICONS[data.type] || ShieldCheck;

  const statusStyles: Record<string, string> = {
    idle: "bg-muted-foreground/30",
    running: "bg-[var(--node-running)] animate-pulse",
    success: "bg-[var(--node-success)]",
    error: "bg-[var(--node-error)]",
  };

  return (
    <div
      className={cn(
        "min-w-[180px] max-w-[220px] rounded-xl border bg-card transition-all duration-200 cursor-pointer",
        selected ? "border-[var(--node-logic)] shadow-lg shadow-[var(--node-logic)]/20" : "border-border hover:border-[var(--node-logic)]/50",
      )}
      onClick={() => selectNode(id)}
    >
      <Handle type="target" position={Position.Left} className="!w-3 !h-3 !bg-[var(--node-logic)] !border-card" />

      <div className="flex items-center gap-2 px-3 py-2 border-b border-border/50">
        <div className={cn("w-2 h-2 rounded-full shrink-0", statusStyles[data.status])} />
        <Icon size={14} className="text-[var(--node-logic)]" />
        <span className="text-sm font-medium truncate">{data.label}</span>
        {data.status === "running" && <Loader2 size={14} className="text-[var(--node-running)] animate-spin" />}
      </div>

      <div className="px-3 py-2">
        {data.type === "quality-gate" && "passCount" in data && (
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span className="text-[var(--node-success)]">{data.passCount} pass</span>
            <span className="text-[var(--node-error)]">{data.failCount} fail</span>
          </div>
        )}
        {data.type === "router" && <p className="text-xs text-muted-foreground">Conditional routing</p>}
        {data.type === "merger" && <p className="text-xs text-muted-foreground">Combine inputs</p>}
      </div>

      <Handle type="source" position={Position.Right} className="!w-3 !h-3 !bg-[var(--node-logic)] !border-card" />
    </div>
  );
}

export const GateNode = memo(GateNodeComponent);
