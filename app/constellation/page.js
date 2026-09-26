"use client";

// View 2 — Constellation screen.
// A zoomed-out, pannable/zoomable React Flow canvas. One center "You" node,
// four branch tracks radiating in fixed, structured directions:
//   Push → up, Pull → down, Legs → left, Core → right.
// Each track has 6 evenly spaced phase nodes, Phase 1 nearest the center.
// Connectors are thin, clean lines — no textures.

import { useCallback, useMemo, useState } from "react";
import { ReactFlow, Background } from "@xyflow/react";
import "@xyflow/react/dist/style.css";

import { APP_NAME, BRAND_COLOR_GOLD, BRAND_COLOR_LIGHT_ACCENT } from "@/config";
import { useAthleteStore } from "@/store/useAthleteStore";
import {
  BRANCHES,
  BRANCH_ORDER,
  getPhase,
  getBenchmark,
} from "@/data/branches";
import { nodeTypes } from "@/components/constellation-nodes";
import BottomSheet from "@/components/BottomSheet";
import WorkoutRunner from "@/components/WorkoutRunner";

const GRAPH_PALETTES = {
  dark: {
    accent: BRAND_COLOR_GOLD,
    line: "#403C35",
    background: "#403C35",
  },
  light: {
    accent: BRAND_COLOR_LIGHT_ACCENT,
    line: "#DED8CE",
    background: "#E2DCD2",
  },
};

// Fixed direction per branch. Horizontal tracks use wider spacing because
// their labels sit beside the node rather than beneath it.
const TRACKS = {
  push: { dir: "up", dx: 0, dy: -1, spacing: 140, from: "top" },
  pull: { dir: "down", dx: 0, dy: 1, spacing: 140, from: "bottom" },
  legs: { dir: "left", dx: -1, dy: 0, spacing: 200, from: "left" },
  core: { dir: "right", dx: 1, dy: 0, spacing: 200, from: "right" },
};

function buildGraph(theme) {
  const palette = GRAPH_PALETTES[theme === "light" ? "light" : "dark"];
  const nodes = [
    { id: "you", type: "center", position: { x: 0, y: 0 }, draggable: false },
  ];
  const edges = [];

  BRANCH_ORDER.forEach((branchId) => {
    const branch = BRANCHES[branchId];
    const track = TRACKS[branchId];

    branch.phases.forEach((p) => {
      const id = `${branchId}-${p.phase}`;
      const first = p.phase === 1;
      const benchmark = getBenchmark(branchId, p.phase);
      nodes.push({
        id,
        type: "phase",
        position: {
          x: track.dx * track.spacing * p.phase,
          y: track.dy * track.spacing * p.phase,
        },
        draggable: false,
        data: {
          phase: p.phase,
          name: benchmark.name,
          branchId,
          dir: track.dir,
          active: first,
        },
      });
      edges.push({
        id: `e-${id}`,
        source: first ? "you" : `${branchId}-${p.phase - 1}`,
        sourceHandle: first ? track.from : undefined,
        target: id,
        type: "straight",
        style: {
          stroke: first ? palette.accent : palette.line,
          strokeWidth: 1.5,
        },
      });
    });

    // Track name just past the final phase.
    const tail = branch.phases.length + 0.8;
    nodes.push({
      id: `${branchId}-label`,
      type: "branchLabel",
      position: {
        x: track.dx * track.spacing * tail,
        y: track.dy * track.spacing * tail,
      },
      draggable: false,
      selectable: false,
      data: { label: branch.name },
    });
  });

  return { nodes, edges };
}

export default function ConstellationScreen() {
  const theme = useAthleteStore((state) => state.theme);
  const { nodes, edges } = useMemo(() => buildGraph(theme), [theme]);
  const [selected, setSelected] = useState(null);
  const [activeWorkout, setActiveWorkout] = useState(null);

  const onNodeClick = useCallback((_event, node) => {
    if (node.type === "phase") {
      setSelected({
        branchId: node.data.branchId,
        phase: getPhase(node.data.branchId, node.data.phase),
      });
    }
  }, []);

  function startPhaseWorkout({ branchId, phaseNumber }) {
    setSelected(null);
    setActiveWorkout({ branchId, phaseNumber });
  }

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
        fitViewOptions={{ padding: 0.15 }}
        minZoom={0.2}
        maxZoom={2}
        panOnDrag
        zoomOnPinch
        nodesDraggable={false}
        nodesConnectable={false}
        elementsSelectable={false}
        proOptions={{ hideAttribution: false }}
        style={{ background: "transparent" }}
      >
        <Background
          color={
            GRAPH_PALETTES[theme === "light" ? "light" : "dark"].background
          }
          gap={28}
          size={1.5}
        />
      </ReactFlow>

      {selected && (
        <BottomSheet
          key={`${selected.branchId}-${selected.phase.phase}`}
          branch={BRANCHES[selected.branchId]}
          phase={selected.phase}
          onClose={() => setSelected(null)}
          onStartWorkout={startPhaseWorkout}
        />
      )}
      {activeWorkout && (
        <WorkoutRunner
          branchId={activeWorkout.branchId}
          phaseNumber={activeWorkout.phaseNumber}
          onClose={() => setActiveWorkout(null)}
        />
      )}
    </main>
  );
}
