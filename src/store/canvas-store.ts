import { create } from "zustand";
import {
  Node,
  Edge,
  Connection,
  addEdge,
  applyNodeChanges,
  applyEdgeChanges,
  NodeChange,
  EdgeChange,
} from "reactflow";
import { v4 as uuid } from "uuid";
import type {
  CanvasNodeData,
  AgentNodeData,
  ContextNodeData,
  QualityGateNodeData,
  FinalOutputNodeData,
  LoopControllerNodeData,
  RouterNodeData,
  MergerNodeData,
  WebhookNodeData,
  CanvasNodeType,
  PipelineLog,
  NodeStatus,
} from "@/types/canvas";

interface CanvasState {
  nodes: Node<CanvasNodeData>[];
  edges: Edge[];
  selectedNodeId: string | null;
  pipelineLogs: PipelineLog[];
  isRunning: boolean;
  isPanelOpen: { left: boolean; right: boolean; bottom: boolean };
  agentChatNodeId: string | null;
  projectName: string;

  onNodesChange: (changes: NodeChange[]) => void;
  onEdgesChange: (changes: EdgeChange[]) => void;
  onConnect: (connection: Connection) => void;
  addNode: (type: CanvasNodeType, position: { x: number; y: number }, overrides?: Partial<CanvasNodeData>) => string;
  removeNode: (id: string) => void;
  updateNodeData: (id: string, data: Partial<CanvasNodeData>) => void;
  setNodeStatus: (id: string, status: NodeStatus) => void;
  selectNode: (id: string | null) => void;
  togglePanel: (panel: "left" | "right" | "bottom") => void;
  setAgentChatNodeId: (id: string | null) => void;
  addLog: (log: Omit<PipelineLog, "id" | "timestamp">) => void;
  clearLogs: () => void;
  setIsRunning: (running: boolean) => void;
  setProjectName: (name: string) => void;
  loadSnapshot: (snapshot: { nodes: Node<CanvasNodeData>[]; edges: Edge[] }, name?: string) => void;
  getNode: (id: string) => Node<CanvasNodeData> | undefined;
  getConnectedInputs: (nodeId: string) => Node<CanvasNodeData>[];
}

function createDefaultAgent(label: string): AgentNodeData {
  return {
    type: "agent",
    label,
    description: "",
    systemPrompt: "You are a helpful AI assistant.",
    model: "anthropic/claude-sonnet-4-6",
    temperature: 0.7,
    maxTokens: 4096,
    topP: 1,
    status: "idle",
    output: "",
    input: "",
    runHistory: [],
    messages: [],
  };
}

function createDefaultContext(type: CanvasNodeType, label: string): ContextNodeData {
  return { type: type as ContextNodeData["type"], label, content: "", status: "idle", output: "" };
}

function createNodeData(type: CanvasNodeType): CanvasNodeData {
  switch (type) {
    case "agent":
    case "mother":
      return createDefaultAgent(type === "mother" ? "Mother" : "Agent");
    case "url": case "pdf": case "image": case "video": case "file": case "text":
      return createDefaultContext(type, type.charAt(0).toUpperCase() + type.slice(1));
    case "quality-gate":
      return { type: "quality-gate", label: "Quality Gate", criteria: "", evaluationMode: "llm", status: "idle", output: "", passCount: 0, failCount: 0 } satisfies QualityGateNodeData;
    case "router":
      return { type: "router", label: "Router", condition: "", status: "idle", output: "" } satisfies RouterNodeData;
    case "merger":
      return { type: "merger", label: "Merger", strategy: "concat", status: "idle", output: "" } satisfies MergerNodeData;
    case "loop-controller":
      return { type: "loop-controller", label: "Loop Controller", maxIterations: 5, currentIteration: 0, breakCondition: "", isBroken: false, status: "idle", output: "" } satisfies LoopControllerNodeData;
    case "final-output":
      return { type: "final-output", label: "Final Output", status: "idle", output: "" } satisfies FinalOutputNodeData;
    case "webhook":
      return { type: "webhook", label: "Webhook", url: "", method: "POST", status: "idle", output: "" } satisfies WebhookNodeData;
    case "file-export":
      return { type: "final-output", label: "File Export", status: "idle", output: "" } satisfies FinalOutputNodeData;
    default:
      return createDefaultAgent("Agent");
  }
}

function getReactFlowNodeType(type: CanvasNodeType): string {
  if (type === "agent" || type === "mother") return "agentNode";
  if (type === "loop-controller") return "loopNode";
  if (type === "quality-gate" || type === "router" || type === "merger") return "gateNode";
  if (type === "final-output" || type === "webhook" || type === "file-export") return "outputNode";
  return "contextNode";
}

export const useCanvasStore = create<CanvasState>((set, get) => ({
  nodes: [],
  edges: [],
  selectedNodeId: null,
  pipelineLogs: [],
  isRunning: false,
  isPanelOpen: { left: true, right: true, bottom: false },
  agentChatNodeId: null,
  projectName: "Untitled Pipeline",

  onNodesChange: (changes) => set({ nodes: applyNodeChanges(changes, get().nodes) }),
  onEdgesChange: (changes) => set({ edges: applyEdgeChanges(changes, get().edges) }),

  onConnect: (connection) => {
    set({
      edges: addEdge(
        { ...connection, type: "smoothstep", animated: true, style: { stroke: "var(--node-agent)", strokeWidth: 2 } },
        get().edges,
      ),
    });
  },

  addNode: (type, position, overrides) => {
    const id = uuid();
    const data = { ...createNodeData(type), ...overrides } as CanvasNodeData;
    const newNode: Node<CanvasNodeData> = { id, type: getReactFlowNodeType(type), position, data };
    set({ nodes: [...get().nodes, newNode] });
    return id;
  },

  removeNode: (id) => {
    set({
      nodes: get().nodes.filter((n) => n.id !== id),
      edges: get().edges.filter((e) => e.source !== id && e.target !== id),
      selectedNodeId: get().selectedNodeId === id ? null : get().selectedNodeId,
    });
  },

  updateNodeData: (id, data) => {
    set({
      nodes: get().nodes.map((n) =>
        n.id === id ? { ...n, data: { ...n.data, ...data } as CanvasNodeData } : n,
      ),
    });
  },

  setNodeStatus: (id, status) => {
    set({
      nodes: get().nodes.map((n) =>
        n.id === id ? { ...n, data: { ...n.data, status } as CanvasNodeData } : n,
      ),
    });
  },

  selectNode: (id) => {
    set({ selectedNodeId: id });
    if (id && !get().isPanelOpen.right) {
      set({ isPanelOpen: { ...get().isPanelOpen, right: true } });
    }
  },

  togglePanel: (panel) => set({ isPanelOpen: { ...get().isPanelOpen, [panel]: !get().isPanelOpen[panel] } }),
  setAgentChatNodeId: (id) => set({ agentChatNodeId: id }),

  addLog: (log) => {
    set({ pipelineLogs: [...get().pipelineLogs, { ...log, id: uuid(), timestamp: Date.now() }] });
  },

  clearLogs: () => set({ pipelineLogs: [] }),
  setIsRunning: (running) => set({ isRunning: running }),
  setProjectName: (name) => set({ projectName: name }),

  loadSnapshot: (snapshot, name) => {
    set({
      nodes: snapshot.nodes,
      edges: snapshot.edges,
      projectName: name || "Untitled Pipeline",
      selectedNodeId: null,
      agentChatNodeId: null,
      pipelineLogs: [],
      isRunning: false,
    });
  },

  getNode: (id) => get().nodes.find((n) => n.id === id),

  getConnectedInputs: (nodeId) => {
    const edges = get().edges.filter((e) => e.target === nodeId);
    return edges.map((e) => get().nodes.find((n) => n.id === e.source)).filter(Boolean) as Node<CanvasNodeData>[];
  },
}));
