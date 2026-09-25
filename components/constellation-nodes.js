"use client";

import { Handle, Position } from "@xyflow/react";
import { useAthleteStore } from "@/store/useAthleteStore";

const hiddenHandle = {
  opacity: 0,
  width: 1,
  height: 1,
  minWidth: 0,
  minHeight: 0,
};

const POSITION_MAP = {
  top: Position.Top,
  bottom: Position.Bottom,
  left: Position.Left,
  right: Position.Right,
};

// For each branch direction: the target handle faces the center, the source faces outward.
const CHAIN_HANDLES = {
  up: { target: Position.Bottom, source: Position.Top },
  down: { target: Position.Top, source: Position.Bottom },
  left: { target: Position.Right, source: Position.Left },
  right: { target: Position.Left, source: Position.Right },
};

// Center origin — the athlete. Shows their first name once onboarded.
export function CenterNode() {
  const name = useAthleteStore((s) => s.name);
  const label = name ? name.split(" ")[0] : "You";
  return (
    <div className="flex h-20 w-20 items-center justify-center rounded-full border-2 border-[#D4AF37] bg-[#0d0900] px-2 text-center text-sm font-bold leading-tight text-[#D4AF37] shadow-[0_0_36px_rgba(212,175,55,0.55)]">
      <span className="truncate">{label}</span>
      {["top", "bottom", "left", "right"].map((pos) => (
        <Handle
          key={pos}
          id={pos}
          type="source"
          position={POSITION_MAP[pos]}
          style={hiddenHandle}
        />
      ))}
    </div>
  );
}

// A phase node. Vertical tracks stack the label under the circle; horizontal
// tracks place the label beside it so the circle stays centered on the line.
export function PhaseNode({ data }) {
  const { active, dir } = data;
  const horizontal = dir === "left" || dir === "right";
  const handles = CHAIN_HANDLES[dir];

  const layout = horizontal
    ? dir === "left"
      ? "w-44 flex-row-reverse items-center gap-2 text-right"
      : "w-44 flex-row items-center gap-2 text-left"
    : "w-32 flex-col items-center text-center";

  return (
    <div className={`flex ${layout}`}>
      <div
        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 font-bold ${
          active
            ? "border-[#D4AF37] bg-[#0d0900] text-[#D4AF37] shadow-[0_0_24px_rgba(212,175,55,0.5)]"
            : "border-[#3d3000] bg-[#0d0900] text-[#b8a060]"
        }`}
      >
        {data.phase}
      </div>
      <p
        className={`text-[11px] leading-tight text-[#b8a060] ${
          horizontal ? "" : "mt-1.5"
        }`}
      >
        {data.name}
      </p>
      <Handle type="target" position={handles.target} style={hiddenHandle} />
      <Handle type="source" position={handles.source} style={hiddenHandle} />
    </div>
  );
}

// Small caps label marking the end of a branch track.
export function BranchLabelNode({ data }) {
  return (
    <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[#5a4a20]">
      {data.label}
    </p>
  );
}

export const nodeTypes = {
  center: CenterNode,
  phase: PhaseNode,
  branchLabel: BranchLabelNode,
};
