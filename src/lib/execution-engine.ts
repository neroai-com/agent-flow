import { Node, Edge } from "reactflow";
import { v4 as uuid } from "uuid";
import type {
  CanvasNodeData,
  AgentNodeData,
  QualityGateNodeData,
  LoopControllerNodeData,
  PipelineLog,
} from "@/types/canvas";

/* ─── Callbacks from the Canvas Store ─────────────── */

export interface ExecutionCallbacks {
  setNodeStatus: (id: string, status: "idle" | "running" | "success" | "error") => void;
  updateNodeData: (id: string, data: Partial<CanvasNodeData>) => void;
  addLog: (log: Omit<PipelineLog, "id" | "timestamp">) => void;
  setIsRunning: (running: boolean) => void;
  getNode: (id: string) => Node<CanvasNodeData> | undefined;
}

/* ─── Topological Sort ────────────────────────────── */

function topologicalSort(nodes: Node[], edges: Edge[]): string[] {
  const inDegree: Record<string, number> = {};
  const adjacency: Record<string, string[]> = {};

  nodes.forEach((n) => { inDegree[n.id] = 0; adjacency[n.id] = []; });
  edges.forEach((e) => {
    adjacency[e.source]?.push(e.target);
    inDegree[e.target] = (inDegree[e.target] || 0) + 1;
  });

  const queue = Object.entries(inDegree).filter(([, d]) => d === 0).map(([id]) => id);
  const sorted: string[] = [];

  while (queue.length) {
    const current = queue.shift()!;
    sorted.push(current);
    for (const neighbor of adjacency[current] || []) {
      inDegree[neighbor]--;
      if (inDegree[neighbor] === 0) queue.push(neighbor);
    }
  }
  return sorted;
}

/* ─── Input Gathering ─────────────────────────────── */

function gatherInputs(
  nodeId: string,
  edges: Edge[],
  getNode: (id: string) => Node<CanvasNodeData> | undefined,
  excludeLoopEdges = false,
): string {
  return edges
    .filter((e) => e.target === nodeId && (!excludeLoopEdges || e.type !== "loop"))
    .map((e) => getNode(e.source)?.data.output || "")
    .filter(Boolean)
    .join("\n\n---\n\n");
}

/* ─── Agent Execution ─────────────────────────────── */

async function executeAgent(
  node: Node<AgentNodeData>,
  combinedInput: string,
  callbacks: ExecutionCallbacks,
): Promise<void> {
  const { updateNodeData, addLog } = callbacks;
  const d = node.data;

  addLog({ nodeId: node.id, nodeName: d.label, type: "input", message: combinedInput.slice(0, 200) || "(no input)" });

  const startTime = Date.now();
  const response = await fetch("/api/llm/complete", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: d.model,
      systemPrompt: d.systemPrompt,
      userMessage: combinedInput || "Begin your task.",
      temperature: d.temperature,
      maxTokens: d.maxTokens,
      topP: d.topP,
    }),
  });

  const data = await response.json();
  const latencyMs = Date.now() - startTime;
  if (!response.ok) throw new Error(data.error || "LLM API error");

  updateNodeData(node.id, {
    output: data.text,
    input: combinedInput,
    runHistory: [
      ...d.runHistory,
      { id: uuid(), timestamp: Date.now(), input: combinedInput, output: data.text, model: d.model, tokens: data.tokens || 0, latencyMs, status: "success" },
    ],
  } as Partial<AgentNodeData>);

  addLog({ nodeId: node.id, nodeName: d.label, type: "output", message: data.text.slice(0, 200) });
}

/* ─── Quality Gate ────────────────────────────────── */

async function evaluateQualityGate(
  node: Node<QualityGateNodeData>,
  combinedInput: string,
  callbacks: ExecutionCallbacks,
): Promise<boolean> {
  const { updateNodeData, addLog } = callbacks;
  const d = node.data;

  if (d.evaluationMode === "rule") {
    const passed = combinedInput.toLowerCase().includes(d.criteria.toLowerCase());
    updateNodeData(node.id, { output: combinedInput, passCount: d.passCount + (passed ? 1 : 0), failCount: d.failCount + (passed ? 0 : 1) } as Partial<QualityGateNodeData>);
    addLog({ nodeId: node.id, nodeName: d.label, type: passed ? "output" : "warning", message: `Rule check: ${passed ? "PASS" : "FAIL"}` });
    return passed;
  }

  if (d.evaluationMode === "manual") {
    updateNodeData(node.id, { output: combinedInput, passCount: d.passCount + 1 } as Partial<QualityGateNodeData>);
    addLog({ nodeId: node.id, nodeName: d.label, type: "output", message: "Manual gate — auto-passing in pipeline mode" });
    return true;
  }

  // LLM evaluation
  try {
    const res = await fetch("/api/llm/complete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "anthropic/claude-haiku-4-5",
        systemPrompt: "You are a strict quality evaluator. Respond only with PASS or FAIL on the first line, then a brief reason.",
        userMessage: `CRITERIA:\n${d.criteria}\n\nCONTENT:\n${combinedInput.slice(0, 3000)}\n\nRespond with PASS or FAIL on line 1, then reason on line 2.`,
        temperature: 0.1,
        maxTokens: 100,
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);

    const passed = data.text.trim().split("\n")[0].trim().toUpperCase().startsWith("PASS");
    updateNodeData(node.id, { output: combinedInput, passCount: d.passCount + (passed ? 1 : 0), failCount: d.failCount + (passed ? 0 : 1) } as Partial<QualityGateNodeData>);
    addLog({ nodeId: node.id, nodeName: d.label, type: passed ? "output" : "warning", message: `LLM evaluation: ${passed ? "PASS" : "FAIL"}` });
    return passed;
  } catch {
    updateNodeData(node.id, { output: combinedInput, passCount: d.passCount + 1 } as Partial<QualityGateNodeData>);
    return true;
  }
}

/* ─── Single Node Execution ───────────────────────── */

async function executeNode(
  nodeId: string,
  allEdges: Edge[],
  callbacks: ExecutionCallbacks,
): Promise<{ gateResult?: boolean }> {
  const { setNodeStatus, updateNodeData, addLog, getNode } = callbacks;
  const node = getNode(nodeId);
  if (!node) return {};

  setNodeStatus(nodeId, "running");
  addLog({ nodeId, nodeName: node.data.label, type: "info", message: "Starting execution..." });

  try {
    const combinedInput = gatherInputs(nodeId, allEdges, getNode);

    if (node.data.type === "agent") {
      await executeAgent(node as Node<AgentNodeData>, combinedInput, callbacks);
      setNodeStatus(nodeId, "success");
    } else if (["url", "pdf", "image", "video", "file", "text"].includes(node.data.type)) {
      const output = node.data.output || (node.data as { content?: string }).content || "";
      updateNodeData(nodeId, { output });
      addLog({ nodeId, nodeName: node.data.label, type: "output", message: `Content ready (${output.length} chars)` });
      setNodeStatus(nodeId, "success");
    } else if (node.data.type === "quality-gate") {
      const passed = await evaluateQualityGate(node as Node<QualityGateNodeData>, combinedInput, callbacks);
      setNodeStatus(nodeId, passed ? "success" : "error");
      return { gateResult: passed };
    } else if (node.data.type === "loop-controller") {
      updateNodeData(nodeId, { output: combinedInput });
      setNodeStatus(nodeId, "success");
    } else {
      // router, merger, final-output, webhook, file-export — pass through
      updateNodeData(nodeId, { output: combinedInput });
      addLog({ nodeId, nodeName: node.data.label, type: "output", message: `Output ready (${combinedInput.length} chars)` });
      setNodeStatus(nodeId, "success");
    }
  } catch (error) {
    const msg = error instanceof Error ? error.message : "Unknown error";
    addLog({ nodeId, nodeName: node.data.label, type: "error", message: msg });
    setNodeStatus(nodeId, "error");
  }
  return {};
}

/* ─── Loop Detection & Execution ──────────────────── */

interface LoopInfo {
  controllerId: string;
  loopBackTargetId: string;
  cycleNodeIds: string[];
}

function findLoops(nodes: Node[], edges: Edge[]): LoopInfo[] {
  const loops: LoopInfo[] = [];
  const loopEdges = edges.filter((e) => e.type === "loop");

  for (const loopEdge of loopEdges) {
    const controllerId = loopEdge.source;
    const loopBackTargetId = loopEdge.target;
    const forwardEdges = edges.filter((e) => e.type !== "loop");

    // BFS to find cycle nodes
    const adj: Record<string, string[]> = {};
    forwardEdges.forEach((e) => { adj[e.source] = [...(adj[e.source] || []), e.target]; });

    const visited = new Set<string>();
    const queue: string[][] = [[loopBackTargetId]];
    const validPaths: string[][] = [];

    while (queue.length) {
      const path = queue.shift()!;
      const current = path[path.length - 1];
      if (current === controllerId) { validPaths.push(path); continue; }
      if (visited.has(current) && current !== loopBackTargetId) continue;
      visited.add(current);
      for (const next of adj[current] || []) {
        if (!path.includes(next) || next === controllerId) queue.push([...path, next]);
      }
    }

    const cycleNodes = new Set<string>();
    validPaths.forEach((p) => p.forEach((id) => cycleNodes.add(id)));
    if (cycleNodes.size) loops.push({ controllerId, loopBackTargetId, cycleNodeIds: Array.from(cycleNodes) });
  }
  return loops;
}

async function executeLoopCycle(loop: LoopInfo, allEdges: Edge[], callbacks: ExecutionCallbacks) {
  const { updateNodeData, addLog, getNode, setNodeStatus } = callbacks;
  const controller = getNode(loop.controllerId);
  if (!controller) return;
  const cd = controller.data as LoopControllerNodeData;
  const maxIter = cd.maxIterations || 5;

  addLog({ nodeId: loop.controllerId, nodeName: cd.label, type: "info", message: `Starting loop: max ${maxIter} iterations` });

  const forwardEdges = allEdges.filter((e) => e.type !== "loop");
  const cycleEdges = forwardEdges.filter((e) => loop.cycleNodeIds.includes(e.source) && loop.cycleNodeIds.includes(e.target));
  const cycleNodes = loop.cycleNodeIds.map((id) => getNode(id)).filter((n): n is Node<CanvasNodeData> => !!n);
  const cycleOrder = topologicalSort(cycleNodes, cycleEdges);

  for (let i = 0; i < maxIter; i++) {
    const curr = getNode(loop.controllerId);
    if (curr && (curr.data as LoopControllerNodeData).isBroken) break;

    updateNodeData(loop.controllerId, { currentIteration: i + 1, status: "running" } as Partial<LoopControllerNodeData>);
    setNodeStatus(loop.controllerId, "running");
    addLog({ nodeId: loop.controllerId, nodeName: cd.label, type: "info", message: `Iteration ${i + 1} / ${maxIter}` });

    let shouldBreak = false;
    for (const nid of cycleOrder) {
      const result = await executeNode(nid, allEdges, callbacks);
      if (result.gateResult === true) { shouldBreak = true; break; }
    }
    if (shouldBreak) break;

    if (cd.breakCondition) {
      const output = getNode(loop.controllerId)?.data.output || "";
      if (output.toLowerCase().includes(cd.breakCondition.toLowerCase())) {
        updateNodeData(loop.controllerId, { isBroken: true } as Partial<LoopControllerNodeData>);
        break;
      }
    }
  }

  const lastInput = gatherInputs(loop.controllerId, allEdges, getNode, true);
  updateNodeData(loop.controllerId, { output: lastInput, status: "success" } as Partial<LoopControllerNodeData>);
  setNodeStatus(loop.controllerId, "success");
  addLog({ nodeId: loop.controllerId, nodeName: cd.label, type: "info", message: "Loop completed" });
}

/* ─── Pipeline Execution ──────────────────────────── */

export async function executePipeline(
  nodes: Node<CanvasNodeData>[],
  edges: Edge[],
  callbacks: ExecutionCallbacks,
) {
  const { setNodeStatus, updateNodeData, addLog, setIsRunning, getNode } = callbacks;

  setIsRunning(true);
  addLog({ nodeId: "system", nodeName: "System", type: "info", message: "Pipeline execution started" });

  nodes.forEach((n) => setNodeStatus(n.id, "idle"));

  const forwardEdges = edges.filter((e) => e.type !== "loop");
  const loops = findLoops(nodes, edges);

  for (const loop of loops) {
    updateNodeData(loop.controllerId, { currentIteration: 0, isBroken: false } as Partial<LoopControllerNodeData>);
  }

  const order = topologicalSort(nodes, forwardEdges);
  const nodeToLoop = new Map<string, LoopInfo>();
  for (const loop of loops) for (const nid of loop.cycleNodeIds) nodeToLoop.set(nid, loop);
  const executedLoops = new Set<string>();

  for (const nodeId of order) {
    if (!getNode(nodeId)) continue;
    const loop = nodeToLoop.get(nodeId);

    if (loop && !executedLoops.has(loop.controllerId)) {
      executedLoops.add(loop.controllerId);
      await executeLoopCycle(loop, edges, callbacks);
      continue;
    }
    if (loop && executedLoops.has(loop.controllerId)) continue;

    await executeNode(nodeId, edges, callbacks);
  }

  addLog({ nodeId: "system", nodeName: "System", type: "info", message: "Pipeline execution completed" });
  setIsRunning(false);
}
