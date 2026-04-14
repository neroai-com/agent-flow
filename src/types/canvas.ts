/* ─── Node Categories & Types ──────────────────────── */

export type NodeCategory = "agent" | "context" | "logic" | "output";

export type AgentNodeType = "agent" | "mother";
export type ContextNodeType = "url" | "pdf" | "image" | "video" | "file" | "text";
export type LogicNodeType = "quality-gate" | "router" | "merger" | "loop-controller";
export type OutputNodeType = "final-output" | "webhook" | "file-export";

export type CanvasNodeType =
  | AgentNodeType
  | ContextNodeType
  | LogicNodeType
  | OutputNodeType;

export type NodeStatus = "idle" | "running" | "success" | "error";

export type ConnectionType = "sequential" | "feedback" | "broadcast" | "merge";

/* ─── LLM Models (LiteLLM-compatible) ────────────── */

export interface LLMModel {
  id: string;
  label: string;
  provider: string;
  contextWindow: number;
  costPer1kInput?: number;
  costPer1kOutput?: number;
}

export const AVAILABLE_MODELS: LLMModel[] = [
  // OpenAI
  { id: "openai/gpt-4o", label: "GPT-4o", provider: "OpenAI", contextWindow: 128000, costPer1kInput: 0.0025, costPer1kOutput: 0.01 },
  { id: "openai/gpt-4o-mini", label: "GPT-4o Mini", provider: "OpenAI", contextWindow: 128000, costPer1kInput: 0.00015, costPer1kOutput: 0.0006 },
  { id: "openai/gpt-4.1", label: "GPT-4.1", provider: "OpenAI", contextWindow: 1047576, costPer1kInput: 0.002, costPer1kOutput: 0.008 },
  { id: "openai/gpt-4.1-mini", label: "GPT-4.1 Mini", provider: "OpenAI", contextWindow: 1047576, costPer1kInput: 0.0004, costPer1kOutput: 0.0016 },
  { id: "openai/o3", label: "o3", provider: "OpenAI", contextWindow: 200000, costPer1kInput: 0.01, costPer1kOutput: 0.04 },
  { id: "openai/o4-mini", label: "o4-mini", provider: "OpenAI", contextWindow: 200000, costPer1kInput: 0.0011, costPer1kOutput: 0.0044 },

  // Anthropic
  { id: "anthropic/claude-opus-4-6", label: "Claude Opus 4.6", provider: "Anthropic", contextWindow: 200000, costPer1kInput: 0.015, costPer1kOutput: 0.075 },
  { id: "anthropic/claude-sonnet-4-6", label: "Claude Sonnet 4.6", provider: "Anthropic", contextWindow: 200000, costPer1kInput: 0.003, costPer1kOutput: 0.015 },
  { id: "anthropic/claude-haiku-4-5", label: "Claude Haiku 4.5", provider: "Anthropic", contextWindow: 200000, costPer1kInput: 0.0008, costPer1kOutput: 0.004 },

  // Google
  { id: "gemini/gemini-2.5-pro", label: "Gemini 2.5 Pro", provider: "Google", contextWindow: 1048576, costPer1kInput: 0.00125, costPer1kOutput: 0.01 },
  { id: "gemini/gemini-2.5-flash", label: "Gemini 2.5 Flash", provider: "Google", contextWindow: 1048576, costPer1kInput: 0.00015, costPer1kOutput: 0.0006 },

  // Mistral
  { id: "mistral/mistral-large-latest", label: "Mistral Large", provider: "Mistral", contextWindow: 128000, costPer1kInput: 0.002, costPer1kOutput: 0.006 },
  { id: "mistral/codestral-latest", label: "Codestral", provider: "Mistral", contextWindow: 256000, costPer1kInput: 0.0003, costPer1kOutput: 0.0009 },

  // Groq
  { id: "groq/llama-3.3-70b-versatile", label: "Llama 3.3 70B", provider: "Groq", contextWindow: 128000, costPer1kInput: 0.00059, costPer1kOutput: 0.00079 },
  { id: "groq/llama-3.1-8b-instant", label: "Llama 3.1 8B", provider: "Groq", contextWindow: 128000, costPer1kInput: 0.00005, costPer1kOutput: 0.00008 },

  // DeepSeek
  { id: "deepseek/deepseek-chat", label: "DeepSeek V3", provider: "DeepSeek", contextWindow: 128000, costPer1kInput: 0.00027, costPer1kOutput: 0.0011 },
  { id: "deepseek/deepseek-reasoner", label: "DeepSeek R1", provider: "DeepSeek", contextWindow: 128000, costPer1kInput: 0.00055, costPer1kOutput: 0.0022 },

  // Ollama (local)
  { id: "ollama/llama3.1", label: "Llama 3.1 (Local)", provider: "Ollama", contextWindow: 128000 },
  { id: "ollama/mistral", label: "Mistral (Local)", provider: "Ollama", contextWindow: 32000 },

  // Perplexity
  { id: "perplexity/sonar-pro", label: "Sonar Pro", provider: "Perplexity", contextWindow: 200000, costPer1kInput: 0.003, costPer1kOutput: 0.015 },
  { id: "perplexity/sonar", label: "Sonar", provider: "Perplexity", contextWindow: 128000, costPer1kInput: 0.001, costPer1kOutput: 0.001 },
];

export const MODEL_PROVIDERS = [
  "OpenAI", "Anthropic", "Google", "Mistral", "Groq", "DeepSeek", "Ollama", "Perplexity",
] as const;

/* ─── Chat Messages ────────────────────────────────── */

export interface ChatMessage {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  timestamp: number;
  tokens?: number;
  latencyMs?: number;
  model?: string;
  isStreaming?: boolean;
}

/* ─── Node Data Models ─────────────────────────────── */

export interface AgentNodeData {
  type: "agent";
  label: string;
  description: string;
  systemPrompt: string;
  model: string;
  temperature: number;
  maxTokens: number;
  topP: number;
  status: NodeStatus;
  output: string;
  input: string;
  runHistory: RunHistoryEntry[];
  messages: ChatMessage[];
  agentId?: string; // reference to AGENT_LIBRARY entry
  config?: Record<string, unknown>;
}

export interface ContextNodeData {
  type: ContextNodeType;
  label: string;
  content: string;
  url?: string;
  fileName?: string;
  status: NodeStatus;
  output: string;
}

export interface QualityGateNodeData {
  type: "quality-gate";
  label: string;
  criteria: string;
  evaluationMode: "llm" | "rule" | "manual";
  status: NodeStatus;
  output: string;
  passCount: number;
  failCount: number;
}

export interface RouterNodeData {
  type: "router";
  label: string;
  condition: string;
  status: NodeStatus;
  output: string;
}

export interface MergerNodeData {
  type: "merger";
  label: string;
  strategy: "concat" | "summary" | "pick-best";
  status: NodeStatus;
  output: string;
}

export interface FinalOutputNodeData {
  type: "final-output";
  label: string;
  status: NodeStatus;
  output: string;
}

export interface WebhookNodeData {
  type: "webhook";
  label: string;
  url: string;
  method: "POST" | "PUT";
  status: NodeStatus;
  output: string;
}

export interface LoopControllerNodeData {
  type: "loop-controller";
  label: string;
  maxIterations: number;
  currentIteration: number;
  breakCondition: string;
  isBroken: boolean;
  status: NodeStatus;
  output: string;
}

export type CanvasNodeData =
  | AgentNodeData
  | ContextNodeData
  | QualityGateNodeData
  | RouterNodeData
  | MergerNodeData
  | FinalOutputNodeData
  | WebhookNodeData
  | LoopControllerNodeData;

/* ─── Run History ──────────────────────────────────── */

export interface RunHistoryEntry {
  id: string;
  timestamp: number;
  input: string;
  output: string;
  model: string;
  tokens: number;
  latencyMs: number;
  status: "success" | "error";
}

/* ─── Pipeline Logs ────────────────────────────────── */

export interface PipelineLog {
  id: string;
  timestamp: number;
  nodeId: string;
  nodeName: string;
  type: "info" | "input" | "output" | "error" | "warning";
  message: string;
}

/* ─── Node Library ─────────────────────────────────── */

export interface NodeLibraryItem {
  type: CanvasNodeType;
  category: NodeCategory;
  label: string;
  description: string;
  icon: string;
}

export const NODE_LIBRARY: NodeLibraryItem[] = [
  // Agents
  { type: "agent", category: "agent", label: "Agent", description: "Autonomous AI agent with configurable LLM", icon: "Bot" },
  { type: "mother", category: "agent", label: "Mother", description: "Meta-agent that generates agent teams", icon: "Crown" },
  // Context
  { type: "url", category: "context", label: "URL", description: "Fetch and extract content from a URL", icon: "Globe" },
  { type: "pdf", category: "context", label: "PDF", description: "Upload and extract text from PDF", icon: "FileText" },
  { type: "image", category: "context", label: "Image", description: "Upload image for vision analysis", icon: "Image" },
  { type: "video", category: "context", label: "Video", description: "Upload video for transcript extraction", icon: "Video" },
  { type: "file", category: "context", label: "File", description: "Upload any file for text extraction", icon: "File" },
  { type: "text", category: "context", label: "Text", description: "Freeform text input node", icon: "Type" },
  // Logic
  { type: "quality-gate", category: "logic", label: "Quality Gate", description: "Evaluate output against criteria", icon: "ShieldCheck" },
  { type: "router", category: "logic", label: "Router", description: "Conditional branching based on rules", icon: "GitBranch" },
  { type: "merger", category: "logic", label: "Merger", description: "Combine multiple inputs into one", icon: "Merge" },
  { type: "loop-controller", category: "logic", label: "Loop Controller", description: "Control iteration loops with break conditions", icon: "RefreshCw" },
  // Output
  { type: "final-output", category: "output", label: "Final Output", description: "Display pipeline end result", icon: "CheckCircle" },
  { type: "webhook", category: "output", label: "Webhook", description: "Send result to external URL", icon: "Send" },
  { type: "file-export", category: "output", label: "File Export", description: "Export result as downloadable file", icon: "Download" },
];

/* ─── Agent Library (pre-built agents from marketplace) ── */

export type AgentCategory =
  | "research" | "audio" | "video" | "content" | "deploy"
  | "data" | "model" | "audit" | "planning" | "finance"
  | "web" | "code" | "social";

export interface ConfigField {
  key: string;
  label: string;
  type: "text" | "select" | "toggle" | "number" | "textarea" | "multiselect" | "url" | "model-select" | "slider";
  placeholder?: string;
  options?: string[];
  defaultValue?: string | boolean | number;
  required?: boolean;
  description?: string;
  min?: number;
  max?: number;
  step?: number;
  section?: "llm" | "agent";
}

export interface AgentDefinition {
  id: string;
  name: string;
  description: string;
  category: AgentCategory;
  icon: string;
  color: string;
  bgColor: string;
  borderColor: string;
  inputs: string[];
  outputs: string[];
  configFields: ConfigField[];
  integrations?: string[];
  credits?: number;
  defaultSystemPrompt?: string;
}

export const LLM_CONFIG_FIELDS: ConfigField[] = [
  { key: "model", label: "Model", type: "model-select", defaultValue: "openai/gpt-4o-mini", required: true, description: "LLM to power this agent (via LiteLLM proxy)", section: "llm" },
  { key: "systemPrompt", label: "System Prompt", type: "textarea", placeholder: "You are a helpful assistant specialized in...", description: "Instructions that define this agent's behavior", section: "llm" },
  { key: "temperature", label: "Temperature", type: "slider", defaultValue: 0.7, min: 0, max: 2, step: 0.05, description: "Higher = more creative, lower = more focused", section: "llm" },
  { key: "maxTokens", label: "Max Output Tokens", type: "number", defaultValue: 4096, description: "Maximum response length", section: "llm" },
  { key: "jsonMode", label: "JSON Output", type: "toggle", defaultValue: false, description: "Force structured JSON response", section: "llm" },
];

/* ─── Pipeline Templates ──────────────────────────── */

export interface PipelineTemplate {
  id: string;
  name: string;
  description: string;
  category: string;
  tags: string[];
  nodes: { id: string; agentId: string; x: number; y: number; config: Record<string, unknown> }[];
  connections: { id: string; fromNodeId: string; toNodeId: string }[];
}

/* ─── Workspace ────────────────────────────────────── */

export interface Project {
  id: string;
  name: string;
  description: string;
  createdAt: number;
  updatedAt: number;
  snapshot: {
    nodes: import("reactflow").Node<CanvasNodeData>[];
    edges: import("reactflow").Edge[];
  };
}

/* ─── LiteLLM Config ──────────────────────────────── */

export interface LiteLLMConfig {
  baseUrl: string;
  apiKey: string;
}
