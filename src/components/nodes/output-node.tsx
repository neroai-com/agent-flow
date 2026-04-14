"use client";

import React, { memo } from "react";
import { Handle, Position, type NodeProps } from "reactflow";
import { CheckCircle, Send, Download, Loader2 } from "lucide-react";
import type { CanvasNodeData } from "@/types/canvas";
import { useCanvasStore } from "@/store/canvas-store";
import { cn } from "@/lib/utils";

const ICONS: Record<string, typeof CheckCircle> = { "final-output": CheckCircle, webhook: Send, "file-export": Download };

function OutputNodeComponent({ id, data, selected }: NodeProps<CanvasNodeData>) {
  const selectNode = useCanvasStore((s) => s.selectNode);
  const Icon = ICONS[data.type] || CheckCircle;

  const statusStyles: Record<string, string> = {
    idle: "bg-muted-foreground/30",
    running: "bg-[var(--node-running)] animate-pulse",
    success: "bg-[var(--node-success)]",
    error: "bg-[var(--node-error)]",
  };

  return (
    <div
      className={cn(
        "min-w-[180px] max-w-[240px] rounded-xl border bg-card transition-all duration-200 cursor-pointer",
        selected ? "border-[var(--node-output)] shadow-lg shadow-[var(--node-output)]/20" : "border-border hover:border-[var(--node-output)]/50",
      )}
      onClick={() => selectNode(id)}
    >
      <Handle type="target" position={Position.Left} className="!w-3 !h-3 !bg-[var(--node-output)] !border-card" />

      <div className="flex items-center gap-2 px-3 py-2 border-b border-border/50">
        <div className={cn("w-2 h-2 rounded-full shrink-0", statusStyles[data.status])} />
        <Icon size={14} className="text-[var(--node-output)]" />
        <span className="text-sm font-medium truncate">{data.label}</span>
        {data.status === "running" && <Loader2 size={14} className="text-[var(--node-running)] animate-spin" />}
      </div>

      {data.output && (
        <div className="px-3 py-2">
          <p className="text-xs text-muted-foreground line-clamp-2">{data.output.slice(0, 100)}</p>
        </div>
      )}
    </div>
  );
}

export const OutputNode = memo(OutputNodeComponent);
