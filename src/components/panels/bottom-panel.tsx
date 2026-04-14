"use client";

import React from "react";
import { useCanvasStore } from "@/store/canvas-store";
import { cn } from "@/lib/utils";

const TYPE_STYLES: Record<string, string> = {
  info: "text-muted-foreground",
  input: "text-[var(--node-context)]",
  output: "text-[var(--node-success)]",
  error: "text-[var(--node-error)]",
  warning: "text-[var(--node-running)]",
};

export function BottomPanel() {
  const logs = useCanvasStore((s) => s.pipelineLogs);
  const clearLogs = useCanvasStore((s) => s.clearLogs);

  return (
    <div className="h-48 bg-card border-t border-border flex flex-col">
      <div className="flex items-center justify-between px-3 py-1.5 border-b border-border/50">
        <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Pipeline Logs</h3>
        <div className="flex items-center gap-2">
          <span className="text-[10px] text-muted-foreground/50">{logs.length} entries</span>
          <button onClick={clearLogs} className="text-[10px] text-muted-foreground hover:text-foreground">Clear</button>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto font-mono text-xs p-2 space-y-0.5">
        {logs.length === 0 ? (
          <p className="text-muted-foreground/40 text-center py-8">No logs yet. Run a pipeline to see execution logs.</p>
        ) : (
          logs.map((log) => (
            <div key={log.id} className="flex gap-2 py-0.5 hover:bg-secondary/30 px-1 rounded">
              <span className="text-muted-foreground/40 shrink-0 w-16">
                {new Date(log.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
              </span>
              <span className={cn("shrink-0 w-14 uppercase text-[10px] font-semibold", TYPE_STYLES[log.type])}>
                [{log.type}]
              </span>
              <span className="text-[var(--node-agent)] shrink-0 max-w-[100px] truncate">{log.nodeName}</span>
              <span className="text-foreground/80 truncate">{log.message}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
