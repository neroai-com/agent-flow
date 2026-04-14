"use client";

import React from "react";
import { Play, Square, PanelLeft, PanelRight, PanelBottom, Loader2, Home } from "lucide-react";
import { useCanvasStore } from "@/store/canvas-store";
import { executePipeline } from "@/lib/execution-engine";
import { cn } from "@/lib/utils";
import Link from "next/link";

export function TopBar() {
  const {
    nodes, edges, projectName, setProjectName,
    isPanelOpen, togglePanel, isRunning,
    setNodeStatus, updateNodeData, addLog, setIsRunning, getNode, clearLogs,
  } = useCanvasStore();

  const handleRun = async () => {
    if (isRunning || nodes.length === 0) return;
    clearLogs();
    await executePipeline(nodes, edges, { setNodeStatus, updateNodeData, addLog, setIsRunning, getNode });
  };

  return (
    <div className="h-12 bg-card border-b border-border flex items-center px-3 gap-3">
      <Link href="/" className="p-1.5 hover:bg-secondary rounded-lg transition-colors" title="Dashboard">
        <Home size={16} className="text-muted-foreground" />
      </Link>

      <div className="w-px h-6 bg-border" />

      <input
        value={projectName}
        onChange={(e) => setProjectName(e.target.value)}
        className="text-sm font-medium bg-transparent border-none focus:outline-none max-w-[200px]"
      />

      <div className="flex-1" />

      {/* Panel toggles */}
      <button onClick={() => togglePanel("left")} className={cn("p-1.5 rounded-lg transition-colors", isPanelOpen.left ? "bg-secondary text-foreground" : "text-muted-foreground hover:bg-secondary")}>
        <PanelLeft size={16} />
      </button>
      <button onClick={() => togglePanel("right")} className={cn("p-1.5 rounded-lg transition-colors", isPanelOpen.right ? "bg-secondary text-foreground" : "text-muted-foreground hover:bg-secondary")}>
        <PanelRight size={16} />
      </button>
      <button onClick={() => togglePanel("bottom")} className={cn("p-1.5 rounded-lg transition-colors", isPanelOpen.bottom ? "bg-secondary text-foreground" : "text-muted-foreground hover:bg-secondary")}>
        <PanelBottom size={16} />
      </button>

      <div className="w-px h-6 bg-border" />

      {/* Run button */}
      <button
        onClick={handleRun}
        disabled={isRunning || nodes.length === 0}
        className={cn(
          "flex items-center gap-2 px-4 py-1.5 rounded-lg text-sm font-medium transition-all",
          isRunning
            ? "bg-[var(--node-running)]/20 text-[var(--node-running)] cursor-wait"
            : "bg-[var(--node-agent)] text-primary-foreground hover:opacity-90 disabled:opacity-50",
        )}
      >
        {isRunning ? (
          <>
            <Loader2 size={14} className="animate-spin" />
            Running...
          </>
        ) : (
          <>
            <Play size={14} />
            Run Pipeline
          </>
        )}
      </button>
    </div>
  );
}
