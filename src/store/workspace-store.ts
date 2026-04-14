import { create } from "zustand";
import { persist } from "zustand/middleware";
import { v4 as uuid } from "uuid";
import type { Project } from "@/types/canvas";

interface WorkspaceState {
  projects: Project[];
  activeProjectId: string | null;
  searchQuery: string;
  sortBy: "name" | "updated" | "created";

  createProject: (name: string, description?: string) => string;
  deleteProject: (id: string) => void;
  duplicateProject: (id: string) => string;
  setActiveProject: (id: string | null) => void;
  updateProject: (id: string, updates: Partial<Project>) => void;
  setSearchQuery: (query: string) => void;
  setSortBy: (sort: "name" | "updated" | "created") => void;
}

export const useWorkspaceStore = create<WorkspaceState>()(
  persist(
    (set, get) => ({
      projects: [],
      activeProjectId: null,
      searchQuery: "",
      sortBy: "updated",

      createProject: (name, description = "") => {
        const id = uuid();
        const now = Date.now();
        const project: Project = {
          id,
          name,
          description,
          createdAt: now,
          updatedAt: now,
          snapshot: { nodes: [], edges: [] },
        };
        set({ projects: [project, ...get().projects], activeProjectId: id });
        return id;
      },

      deleteProject: (id) => {
        set({
          projects: get().projects.filter((p) => p.id !== id),
          activeProjectId: get().activeProjectId === id ? null : get().activeProjectId,
        });
      },

      duplicateProject: (id) => {
        const original = get().projects.find((p) => p.id === id);
        if (!original) return id;
        const newId = uuid();
        const now = Date.now();
        set({
          projects: [
            { ...original, id: newId, name: `${original.name} (Copy)`, createdAt: now, updatedAt: now },
            ...get().projects,
          ],
        });
        return newId;
      },

      setActiveProject: (id) => set({ activeProjectId: id }),

      updateProject: (id, updates) => {
        set({
          projects: get().projects.map((p) =>
            p.id === id ? { ...p, ...updates, updatedAt: Date.now() } : p,
          ),
        });
      },

      setSearchQuery: (query) => set({ searchQuery: query }),
      setSortBy: (sort) => set({ sortBy: sort }),
    }),
    { name: "agentflow-workspace" },
  ),
);
