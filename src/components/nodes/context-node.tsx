"use client";

import React, { memo } from "react";
import { Handle, Position, type NodeProps } from "reactflow";
import { Globe, FileText, ImageIcon, Video, File, Type, Loader2 } from "lucide-react";
import type { ContextNodeData } from "@/types/canvas";
import { useCanvasStore } from "@/store/canvas-store";
import { cn } from "@/lib/utils";

const ICONS: Record<string, typeof Globe> = { url: Globe, pdf: FileText, image: ImageIcon, video: Video, file: File, text: Type };

function ContextNodeComponent({ id, data, selected }: NodeProps<ContextNodeData>) {
  const selectNode = useCanvasStore((s) => s.selectNode);
  const Icon = ICONS[data.type] || File;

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
        selected ? "border-[var(--node-context)] shadow-lg shadow-[var(--node-context)]/20" : "border-border hover:border-[var(--node-context)]/50",
      )}
      onClick={() => selectNode(id)}
    >
      <div className="flex items-center gap-2 px-3 py-2 border-b border-border/50">
        <div className={cn("w-2 h-2 rounded-full shrink-0", statusStyles[data.status])} />
        <Icon size={14} className="text-[var(--node-context)]" />
        <span className="text-sm font-medium truncate">{data.label}</span>
        {data.status === "running" && <Loader2 size={14} className="text-[var(--node-running)] animate-spin" />}
      </div>

      <div className="px-3 py-2">
        <p className="text-xs text-muted-foreground truncate">
          {data.content ? `${data.content.slice(0, 80)}...` : data.url || "No content set"}
        </p>
      </div>

      <Handle type="source" position={Position.Right} className="!w-3 !h-3 !bg-[var(--node-context)] !border-card" />
    </div>
  );
}

export const ContextNode = memo(ContextNodeComponent);
