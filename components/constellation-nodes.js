"use client";

import { Handle, Position } from "@xyflow/react";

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

// Center origin — the athlete.
export function CenterNode() {
  return (
    <div className="flex h-20 w-20 items-center justify-center rounded-full border-2 border-[#D4AF37] bg-[#0d0900] font-bold text-[#D4AF37] shadow-[0_0_36px_rgba(212,175,55,0.55)]">
      You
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

// A populated phase node (Push branch in V1). Vertical chain: target below, source above.
export function PhaseNode({ data }) {
  const active = data.active;
  return (
    <div className="flex w-32 flex-col items-center text-center">
      <div
        className={`flex h-12 w-12 items-center justify-center rounded-full border-2 font-bold ${
          active
            ? "border-[#D4AF37] bg-[#0d0900] text-[#D4AF37] shadow-[0_0_24px_rgba(212,175,55,0.5)]"
            : "border-[#3d3000] bg-[#0d0900] text-[#b8a060]"
        }`}
      >
        {data.phase}
      </div>
      <p className="mt-1.5 text-[11px] leading-tight text-[#b8a060]">
        {data.name}
      </p>
      <Handle type="target" position={Position.Bottom} style={hiddenHandle} />
      <Handle type="source" position={Position.Top} style={hiddenHandle} />
    </div>
  );
}

// Greyed-out placeholder track label for branches not yet populated.
export function BranchLabelNode({ data }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-[#2a2000] bg-[#0d0900]/80 px-5 py-3 text-center opacity-50">
      <p className="font-semibold text-[#8a7040]">{data.label}</p>
      <p className="text-[10px] uppercase tracking-widest text-[#3d3000]">
        Coming soon
      </p>
      <Handle
        type="target"
        position={POSITION_MAP[data.handlePos]}
        style={hiddenHandle}
      />
    </div>
  );
}

export const nodeTypes = {
  center: CenterNode,
  phase: PhaseNode,
  branchLabel: BranchLabelNode,
};
