"use client";

import React, { useState } from "react";
import { Bot, Crown, Globe, FileText, ImageIcon, Video, File, Type, ShieldCheck, GitBranch, Merge, RefreshCw, CheckCircle, Send, Download, Search, ChevronDown, ChevronRight } from "lucide-react";
import { NODE_LIBRARY, type NodeCategory } from "@/types/canvas";
import { useCanvasStore } from "@/store/canvas-store";
import { AGENT_LIBRARY, AGENT_CATEGORIES } from "@/lib/agents";
import { cn } from "@/lib/utils";

const LUCIDE_ICONS: Record<string, typeof Bot> = {
  Bot, Crown, Globe, FileText, Image: ImageIcon, Video, File, Type,
  ShieldCheck, GitBranch, Merge, RefreshCw, CheckCircle, Send, Download,
};

const CATEGORY_COLORS: Record<NodeCategory, string> = {
  agent: "text-[var(--node-agent)]",
  context: "text-[var(--node-context)]",
  logic: "text-[var(--node-logic)]",
  output: "text-[var(--node-output)]",
};

const CATEGORY_LABELS: Record<NodeCategory, string> = {
  agent: "Agents",
  context: "Context / Input",
  logic: "Logic / Flow Control",
  output: "Output",
};

export function LeftPanel() {
  const addNode = useCanvasStore((s) => s.addNode);
  const [search, setSearch] = useState("");
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set(["agent", "marketplace"]));
  const [marketplaceFilter, setMarketplaceFilter] = useState("all");

  const toggleCategory = (cat: string) => {
    const next = new Set(expandedCategories);
    next.has(cat) ? next.delete(cat) : next.add(cat);
    setExpandedCategories(next);
  };

  const handleDragStart = (e: React.DragEvent, type: string, agentId?: string) => {
    e.dataTransfer.setData("application/agentflow-node", JSON.stringify({ type, agentId }));
    e.dataTransfer.effectAllowed = "move";
  };

  const filteredAgents = AGENT_LIBRARY.filter((a) => {
    if (search && !a.name.toLowerCase().includes(search.toLowerCase())) return false;
    if (marketplaceFilter !== "all" && a.category !== marketplaceFilter) return false;
    return true;
  });

  const categories = Object.groupBy(NODE_LIBRARY, (item) => item.category) as Record<NodeCategory, typeof NODE_LIBRARY>;

  return (
    <div className="w-64 bg-card border-r border-border flex flex-col h-full overflow-hidden">
      <div className="p-3 border-b border-border">
        <div className="relative">
          <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search nodes & agents..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 text-sm bg-secondary rounded-lg border border-border focus:border-[var(--node-agent)] focus:outline-none"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {/* Core Node Types */}
        {(Object.entries(categories) as [NodeCategory, typeof NODE_LIBRARY][]).map(([cat, items]) => (
          <div key={cat}>
            <button
              onClick={() => toggleCategory(cat)}
              className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground hover:bg-secondary/50"
            >
              {expandedCategories.has(cat) ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
              <span className={CATEGORY_COLORS[cat]}>{CATEGORY_LABELS[cat]}</span>
              <span className="ml-auto text-[10px] text-muted-foreground/50">{items?.length}</span>
            </button>
            {expandedCategories.has(cat) && items?.map((item) => {
              const Icon = LUCIDE_ICONS[item.icon] || Bot;
              return (
                <div
                  key={item.type}
                  draggable
                  onDragStart={(e) => handleDragStart(e, item.type)}
                  onClick={() => addNode(item.type, { x: 300 + Math.random() * 200, y: 200 + Math.random() * 200 })}
                  className="flex items-center gap-2.5 px-4 py-1.5 cursor-grab hover:bg-secondary/70 transition-colors active:cursor-grabbing"
                >
                  <Icon size={14} className={CATEGORY_COLORS[item.category]} />
                  <div className="min-w-0">
                    <p className="text-sm truncate">{item.label}</p>
                    <p className="text-[10px] text-muted-foreground truncate">{item.description}</p>
                  </div>
                </div>
              );
            })}
          </div>
        ))}

        {/* Agent Marketplace */}
        <div>
          <button
            onClick={() => toggleCategory("marketplace")}
            className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground hover:bg-secondary/50"
          >
            {expandedCategories.has("marketplace") ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
            <span className="text-[var(--node-agent)]">Agent Marketplace</span>
            <span className="ml-auto text-[10px] text-muted-foreground/50">{AGENT_LIBRARY.length}</span>
          </button>
          {expandedCategories.has("marketplace") && (
            <>
              <div className="px-3 py-1.5 flex flex-wrap gap-1">
                {AGENT_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => setMarketplaceFilter(cat.id)}
                    className={cn(
                      "text-[10px] px-2 py-0.5 rounded-full border transition-colors",
                      marketplaceFilter === cat.id
                        ? "bg-[var(--node-agent)] text-primary-foreground border-transparent"
                        : "border-border text-muted-foreground hover:border-[var(--node-agent)]/50",
                    )}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
              {filteredAgents.map((agent) => (
                <div
                  key={agent.id}
                  draggable
                  onDragStart={(e) => handleDragStart(e, "agent", agent.id)}
                  onClick={() => addNode("agent", { x: 300 + Math.random() * 200, y: 200 + Math.random() * 200 }, {
                    label: agent.name,
                    description: agent.description,
                    systemPrompt: agent.defaultSystemPrompt || "",
                    agentId: agent.id,
                  } as Partial<import("@/types/canvas").AgentNodeData>)}
                  className="flex items-center gap-2.5 px-4 py-1.5 cursor-grab hover:bg-secondary/70 transition-colors active:cursor-grabbing"
                >
                  <div className="w-6 h-6 rounded-md flex items-center justify-center text-xs shrink-0" style={{ backgroundColor: agent.bgColor, color: agent.color }}>
                    {agent.name.charAt(0)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1">
                      <p className="text-sm truncate">{agent.name}</p>
                      {agent.credits && <span className="text-[9px] text-muted-foreground/50 shrink-0">{agent.credits}cr</span>}
                    </div>
                    <p className="text-[10px] text-muted-foreground truncate">{agent.description}</p>
                  </div>
                </div>
              ))}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
