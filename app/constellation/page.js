"use client";

// View 2 — Constellation screen.
// A zoomed-out, pannable/zoomable React Flow canvas. One center "You" node,
// four branch tracks radiating in fixed, structured directions:
//   Push → up, Pull → down, Legs → left, Core → right.
// V1: only Push renders its 6 real nodes; the other branches are greyed
// placeholder tracks. Connectors are thin, clean lines — no textures.

import { useCallback, useMemo, useState } from "react";
import { ReactFlow, Background } from "@xyflow/react";
import "@xyflow/react/dist/style.css";

import { APP_NAME } from "@/config";
import { BRANCHES } from "@/data/branches";
import { nodeTypes } from "@/components/constellation-nodes";
import BottomSheet from "@/components/BottomSheet";

const GOLD = "#D4AF37";
const LINE = "#3d3000"; // thin, warm dark gold line
const PHASE_SPACING = 130;

function buildGraph() {
  const nodes = [
    { id: "you", type: "center", position: { x: 0, y: 0 }, draggable: false },
  ];
  const edges = [];

  // Push — fully populated, ascending upward from center.
  BRANCHES.push.phases.forEach((p) => {
    const id = `push-${p.phase}`;
    nodes.push({
      id,
      type: "phase",
      position: { x: 0, y: -PHASE_SPACING * p.phase },
      draggable: false,
      data: { ...p, branchId: "push", active: p.phase === 1 },
    });
    edges.push({
      id: `e-${id}`,
      source: p.phase === 1 ? "you" : `push-${p.phase - 1}`,
      sourceHandle: p.phase === 1 ? "top" : undefined,
      target: id,
      type: "straight",
      style: {
        stroke: p.phase === 1 ? GOLD : LINE,
        strokeWidth: 1.5,
      },
    });
  });

  // Placeholder tracks: Pull (down), Legs (left), Core (right).
  const placeholders = [
    {
      branch: BRANCHES.pull,
      pos: { x: 0, y: 260 },
      from: "bottom",
      handlePos: "top",
    },
    {
      branch: BRANCHES.legs,
      pos: { x: -280, y: 0 },
      from: "left",
      handlePos: "right",
    },
    {
      branch: BRANCHES.core,
      pos: { x: 280, y: 0 },
      from: "right",
      handlePos: "left",
    },
  ];

  placeholders.forEach(({ branch, pos, from, handlePos }) => {
    const id = `${branch.id}-label`;
    nodes.push({
      id,
      type: "branchLabel",
      position: pos,
      draggable: false,
      data: { label: branch.name, handlePos },
    });
    edges.push({
      id: `e-${id}`,
      source: "you",
      sourceHandle: from,
      target: id,
      type: "straight",
      style: { stroke: LINE, strokeWidth: 1.5, strokeDasharray: "4 4" },
    });
  });

  return { nodes, edges };
}

export default function ConstellationScreen() {
  const { nodes, edges } = useMemo(() => buildGraph(), []);
  const [selected, setSelected] = useState(null);

  const onNodeClick = useCallback((_event, node) => {
    if (node.type === "phase") {
      setSelected({ phase: node.data.phase, name: node.data.name });
    }
  }, []);

  return (
    <main className="h-dvh pb-16">
      <header className="pointer-events-none absolute inset-x-0 top-0 z-10 px-5 pt-6">
        <h1 className="text-lg font-bold tracking-widest text-[#D4AF37]">
          {APP_NAME}
        </h1>
        <p className="text-sm text-[#8a7040]">The Constellation</p>
      </header>

      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodeClick={onNodeClick}
        nodeOrigin={[0.5, 0.5]}
        fitView
        fitViewOptions={{ padding: 0.25 }}
        minZoom={0.3}
        maxZoom={2}
        panOnDrag
        zoomOnPinch
        nodesDraggable={false}
        nodesConnectable={false}
        elementsSelectable={false}
        proOptions={{ hideAttribution: false }}
        style={{ background: "transparent" }}
      >
        <Background color="#2a2000" gap={28} size={1.5} />
      </ReactFlow>

      {selected && (
        <BottomSheet
          key={selected.phase}
          branch={BRANCHES.push}
          phase={selected}
          onClose={() => setSelected(null)}
        />
      )}
    </main>
  );
}
