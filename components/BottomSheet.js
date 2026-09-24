"use client";

import { useEffect, useRef, useState } from "react";
import {
  PHASE_LABELS,
  PHASE_DESCRIPTIONS,
  getRequirement,
} from "@/data/branches";

const PARTIAL_HEIGHT = 300; // px visible in the partial (Apple Maps-style) state

/**
 * Apple Maps-style bottom sheet.
 * Opens partially; drag the handle upward to expand, downward to collapse/close.
 *
 * Props:
 *  - branch: branch object from data/branches
 *  - phase:  { phase, name } — the tapped phase
 *  - onClose: () => void
 */
export default function BottomSheet({ branch, phase, onClose }) {
  const [snap, setSnap] = useState("partial"); // "partial" | "full"
  const [dragOffset, setDragOffset] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [logged, setLogged] = useState(false);
  const startY = useRef(0);
  const loggedTimer = useRef(null);

  useEffect(() => {
    return () => clearTimeout(loggedTimer.current);
  }, []);

  const requirement = getRequirement(branch, phase.phase);
  const isActive = phase.phase === 1;

  function onPointerDown(e) {
    startY.current = e.clientY;
    setDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function onPointerMove(e) {
    if (!dragging) return;
    setDragOffset(e.clientY - startY.current);
  }

  function onPointerUp() {
    if (!dragging) return;
    setDragging(false);
    const delta = dragOffset;
    setDragOffset(0);
    if (delta < -60) {
      setSnap("full");
    } else if (delta > 60) {
      if (snap === "full") setSnap("partial");
      else onClose();
    }
  }

  function logSet() {
    setLogged(true);
    clearTimeout(loggedTimer.current);
    loggedTimer.current = setTimeout(() => setLogged(false), 2000);
  }

  const baseTranslate =
    snap === "full" ? "0px" : `calc(100% - ${PARTIAL_HEIGHT}px)`;

  return (
    <div className="fixed inset-0 z-50">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Sheet */}
      <div
        className={`absolute inset-x-0 bottom-0 mx-auto flex h-[85dvh] max-w-lg flex-col rounded-t-3xl border border-b-0 border-[#2a2000] bg-[#0a0700] shadow-[0_-8px_40px_rgba(212,175,55,0.08)] ${
          dragging ? "" : "transition-transform duration-300 ease-out"
        }`}
        style={{
          transform: `translateY(calc(${baseTranslate} + ${Math.max(
            dragOffset,
            snap === "full" ? 0 : -9999,
          )}px))`,
        }}
      >
        {/* Drag handle */}
        <div
          className="flex cursor-grab touch-none justify-center py-3 active:cursor-grabbing"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        >
          <div className="h-1.5 w-12 rounded-full bg-[#3d3000]" />
        </div>

        <div className="flex-1 overflow-y-auto px-6 pb-10">
          {/* Header / quick stats — visible in partial state */}
          <div className="flex items-start justify-between gap-4">
            <div>
              <p
                className={`text-xs font-semibold uppercase tracking-widest ${
                  isActive ? "text-[#D4AF37]" : "text-[#8a7040]"
                }`}
              >
                {branch.name} · Phase {phase.phase} —{" "}
                {PHASE_LABELS[phase.phase]}
              </p>
              <h2 className="mt-1 text-2xl font-bold text-white">
                {phase.name}
              </h2>
            </div>
            <button
              onClick={onClose}
              aria-label="Close"
              className="rounded-full bg-[#1a1400] px-3 py-1 text-sm text-[#b8a060]"
            >
              ✕
            </button>
          </div>

          <p className="mt-3 text-sm text-[#b8a060]">
            {requirement ? (
              <>
                Requires:{" "}
                <span className="text-white">
                  Phase {requirement.phase} — {requirement.name}
                </span>
              </>
            ) : (
              <>Requires: none — this is where the journey begins.</>
            )}
          </p>

          <button
            onClick={logSet}
            className={`mt-5 w-full rounded-xl py-3 text-center font-semibold transition-colors duration-200 ${
              logged
                ? "bg-[#D4AF37] text-black"
                : "border border-[#3d3000] bg-[#1a1400] text-white active:bg-[#2a2000]"
            }`}
          >
            {logged ? "✓ Set logged" : "Log a set"}
          </button>

          {/* Deeper content — revealed by dragging the sheet upward */}
          <div className="mt-8 border-t border-[#2a2000] pt-6">
            <h3 className="text-sm font-semibold uppercase tracking-widest text-[#8a7040]">
              About this phase
            </h3>
            <p className="mt-2 text-[#e8d898]">
              {PHASE_DESCRIPTIONS[phase.phase]}
            </p>
            <p className="mt-6 text-sm italic text-[#5a4a20]">
              Coaching cues and common mistakes will live here — content coming
              soon.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
