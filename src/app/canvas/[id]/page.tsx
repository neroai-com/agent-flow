"use client";

import React from "react";
import { TopBar } from "@/components/panels/top-bar";
import { LeftPanel } from "@/components/panels/left-panel";
import { RightPanel } from "@/components/panels/right-panel";
import { BottomPanel } from "@/components/panels/bottom-panel";
import { PipelineCanvas } from "@/components/pipeline-canvas";
import { useCanvasStore } from "@/store/canvas-store";

export default function CanvasPage() {
  const isPanelOpen = useCanvasStore((s) => s.isPanelOpen);

  return (
    <div className="h-screen flex flex-col bg-background overflow-hidden">
      <TopBar />
      <div className="flex-1 flex overflow-hidden">
        {isPanelOpen.left && <LeftPanel />}
        <div className="flex-1 flex flex-col overflow-hidden">
          <PipelineCanvas />
          {isPanelOpen.bottom && <BottomPanel />}
        </div>
        {isPanelOpen.right && <RightPanel />}
      </div>
    </div>
  );
}
