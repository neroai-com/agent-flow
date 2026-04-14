"use client";

import React, { useCallback, useRef } from "react";
import ReactFlow, {
  Background,
  Controls,
  MiniMap,
  type ReactFlowInstance,
  type Connection,
  type NodeChange,
  type EdgeChange,
} from "reactflow";
import "reactflow/dist/style.css";

import { useCanvasStore } from "@/store/canvas-store";
import { AgentNode } from "@/components/nodes/agent-node";
import { ContextNode } from "@/components/nodes/context-node";
import { GateNode } from "@/components/nodes/gate-node";
import { OutputNode } from "@/components/nodes/output-node";
import { LoopNode } from "@/components/nodes/loop-node";
import type { CanvasNodeType } from "@/types/canvas";
import { AGENT_LIBRARY } from "@/lib/agents";

const nodeTypes = {
  agentNode: AgentNode,
  contextNode: ContextNode,
  gateNode: GateNode,
  outputNode: OutputNode,
  loopNode: LoopNode,
};

export function PipelineCanvas() {
  const reactFlowWrapper = useRef<HTMLDivElement>(null);
  const reactFlowInstance = useRef<ReactFlowInstance | null>(null);

  const { nodes, edges, onNodesChange, onEdgesChange, onConnect, addNode, selectNode } = useCanvasStore();

  const handleNodesChange = useCallback((changes: NodeChange[]) => onNodesChange(changes), [onNodesChange]);
  const handleEdgesChange = useCallback((changes: EdgeChange[]) => onEdgesChange(changes), [onEdgesChange]);
  const handleConnect = useCallback((connection: Connection) => onConnect(connection), [onConnect]);

  const onInit = useCallback((instance: ReactFlowInstance) => {
    reactFlowInstance.current = instance;
  }, []);

  const onDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  }, []);

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    const data = e.dataTransfer.getData("application/agentflow-node");
    if (!data || !reactFlowInstance.current || !reactFlowWrapper.current) return;

    const { type, agentId } = JSON.parse(data) as { type: string; agentId?: string };
    const bounds = reactFlowWrapper.current.getBoundingClientRect();
    const position = reactFlowInstance.current.project({ x: e.clientX - bounds.left, y: e.clientY - bounds.top });

    if (agentId) {
      const agentDef = AGENT_LIBRARY.find((a) => a.id === agentId);
      if (agentDef) {
        addNode("agent" as CanvasNodeType, position, {
          label: agentDef.name,
          description: agentDef.description,
          systemPrompt: agentDef.defaultSystemPrompt || "",
          agentId: agentDef.id,
        } as Record<string, unknown>);
        return;
      }
    }
    addNode(type as CanvasNodeType, position);
  }, [addNode]);

  const onPaneClick = useCallback(() => selectNode(null), [selectNode]);

  return (
    <div ref={reactFlowWrapper} className="flex-1 h-full">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={handleNodesChange}
        onEdgesChange={handleEdgesChange}
        onConnect={handleConnect}
        onInit={onInit}
        onDragOver={onDragOver}
        onDrop={onDrop}
        onPaneClick={onPaneClick}
        nodeTypes={nodeTypes}
        fitView
        proOptions={{ hideAttribution: true }}
        defaultEdgeOptions={{
          type: "smoothstep",
          animated: true,
          style: { stroke: "var(--node-agent)", strokeWidth: 2 },
        }}
      >
        <Background color="var(--canvas-grid)" gap={20} size={1} />
        <Controls className="!bg-card !border-border !rounded-lg [&>button]:!bg-card [&>button]:!border-border [&>button]:!text-foreground" />
        <MiniMap
          nodeStrokeWidth={3}
          className="!bg-card"
          maskColor="rgba(0, 0, 0, 0.1)"
        />
      </ReactFlow>
    </div>
  );
}
