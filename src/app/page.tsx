"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Plus, Search, Grid3X3, List, MoreVertical, Copy, Trash2,
  Workflow, Clock, ArrowUpDown, Zap,
} from "lucide-react";
import { useWorkspaceStore } from "@/store/workspace-store";
import { PIPELINE_TEMPLATES } from "@/lib/agents";
import { cn } from "@/lib/utils";

export default function DashboardPage() {
  const router = useRouter();
  const { projects, createProject, deleteProject, duplicateProject, searchQuery, setSearchQuery, sortBy, setSortBy } = useWorkspaceStore();
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [showTemplates, setShowTemplates] = useState(false);
  const [menuOpenId, setMenuOpenId] = useState<string | null>(null);

  const filteredProjects = projects
    .filter((p) => !searchQuery || p.name.toLowerCase().includes(searchQuery.toLowerCase()))
    .sort((a, b) => {
      if (sortBy === "name") return a.name.localeCompare(b.name);
      if (sortBy === "created") return b.createdAt - a.createdAt;
      return b.updatedAt - a.updatedAt;
    });

  const handleNewProject = () => {
    const id = createProject("Untitled Pipeline");
    router.push(`/canvas/${id}`);
  };

  const handleTemplateSelect = (templateId: string) => {
    const template = PIPELINE_TEMPLATES.find((t) => t.id === templateId);
    if (!template) return;
    const id = createProject(template.name, template.description);
    router.push(`/canvas/${id}`);
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-[var(--node-agent)] flex items-center justify-center">
              <Workflow size={18} className="text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-lg font-semibold">AgentFlow</h1>
              <p className="text-xs text-muted-foreground">Visual AI Pipeline Builder</p>
            </div>
          </div>
          <button
            onClick={handleNewProject}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-opacity"
          >
            <Plus size={16} />
            New Pipeline
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8">
        {/* Templates section */}
        <section className="mb-8">
          <button
            onClick={() => setShowTemplates(!showTemplates)}
            className="flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground mb-3"
          >
            <Zap size={14} />
            Pipeline Templates
            <span className="text-[10px] bg-secondary px-1.5 py-0.5 rounded">{PIPELINE_TEMPLATES.length}</span>
          </button>
          {showTemplates && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
              {PIPELINE_TEMPLATES.map((template) => (
                <button
                  key={template.id}
                  onClick={() => handleTemplateSelect(template.id)}
                  className="text-left p-4 rounded-xl border border-border bg-card hover:border-[var(--node-agent)]/50 transition-all group"
                >
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-xs px-2 py-0.5 rounded bg-secondary text-muted-foreground">{template.category}</span>
                  </div>
                  <h3 className="font-medium text-sm mb-1 group-hover:text-[var(--node-agent)]">{template.name}</h3>
                  <p className="text-xs text-muted-foreground line-clamp-2">{template.description}</p>
                  <div className="flex gap-1 mt-2">
                    {template.tags.map((tag) => (
                      <span key={tag} className="text-[9px] px-1.5 py-0.5 rounded bg-secondary/50 text-muted-foreground/60">{tag}</span>
                    ))}
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Toolbar */}
        <div className="flex items-center gap-3 mb-6">
          <div className="relative flex-1 max-w-md">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search pipelines..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-sm bg-secondary rounded-lg border border-border focus:border-[var(--node-agent)] focus:outline-none"
            />
          </div>

          <button onClick={() => setSortBy(sortBy === "updated" ? "name" : sortBy === "name" ? "created" : "updated")} className="flex items-center gap-1.5 px-3 py-2 text-sm text-muted-foreground hover:text-foreground bg-secondary rounded-lg border border-border">
            <ArrowUpDown size={14} />
            {sortBy === "updated" ? "Recent" : sortBy === "name" ? "Name" : "Created"}
          </button>

          <div className="flex rounded-lg border border-border overflow-hidden">
            <button onClick={() => setViewMode("grid")} className={cn("p-2", viewMode === "grid" ? "bg-secondary" : "hover:bg-secondary/50")}>
              <Grid3X3 size={14} />
            </button>
            <button onClick={() => setViewMode("list")} className={cn("p-2", viewMode === "list" ? "bg-secondary" : "hover:bg-secondary/50")}>
              <List size={14} />
            </button>
          </div>
        </div>

        {/* Projects */}
        {filteredProjects.length === 0 ? (
          <div className="text-center py-20">
            <Workflow size={48} className="mx-auto text-muted-foreground/20 mb-4" />
            <h2 className="text-lg font-medium mb-2">No pipelines yet</h2>
            <p className="text-sm text-muted-foreground mb-6">Create your first pipeline or start from a template.</p>
            <button onClick={handleNewProject} className="px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:opacity-90">
              <Plus size={14} className="inline mr-1" />
              New Pipeline
            </button>
          </div>
        ) : viewMode === "grid" ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredProjects.map((project) => (
              <div key={project.id} className="relative group">
                <Link href={`/canvas/${project.id}`} className="block p-4 rounded-xl border border-border bg-card hover:border-[var(--node-agent)]/50 transition-all">
                  <div className="flex items-start justify-between mb-3">
                    <h3 className="font-medium text-sm truncate pr-2">{project.name}</h3>
                    <button
                      onClick={(e) => { e.preventDefault(); setMenuOpenId(menuOpenId === project.id ? null : project.id); }}
                      className="p-1 hover:bg-secondary rounded opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <MoreVertical size={14} />
                    </button>
                  </div>
                  {project.description && <p className="text-xs text-muted-foreground line-clamp-2 mb-3">{project.description}</p>}
                  <div className="flex items-center gap-2 text-[10px] text-muted-foreground/60">
                    <Clock size={10} />
                    {new Date(project.updatedAt).toLocaleDateString()}
                    <span className="ml-auto">{project.snapshot.nodes.length} nodes</span>
                  </div>
                </Link>
                {menuOpenId === project.id && (
                  <div className="absolute right-2 top-12 bg-popover border border-border rounded-lg shadow-lg py-1 z-10">
                    <button onClick={() => { duplicateProject(project.id); setMenuOpenId(null); }} className="w-full flex items-center gap-2 px-3 py-1.5 text-sm hover:bg-secondary">
                      <Copy size={12} /> Duplicate
                    </button>
                    <button onClick={() => { deleteProject(project.id); setMenuOpenId(null); }} className="w-full flex items-center gap-2 px-3 py-1.5 text-sm text-destructive hover:bg-secondary">
                      <Trash2 size={12} /> Delete
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-2">
            {filteredProjects.map((project) => (
              <Link key={project.id} href={`/canvas/${project.id}`} className="flex items-center gap-4 p-3 rounded-lg border border-border bg-card hover:border-[var(--node-agent)]/50 transition-all">
                <Workflow size={16} className="text-muted-foreground shrink-0" />
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-medium truncate">{project.name}</h3>
                  {project.description && <p className="text-xs text-muted-foreground truncate">{project.description}</p>}
                </div>
                <span className="text-xs text-muted-foreground shrink-0">{project.snapshot.nodes.length} nodes</span>
                <span className="text-xs text-muted-foreground/50 shrink-0">{new Date(project.updatedAt).toLocaleDateString()}</span>
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
