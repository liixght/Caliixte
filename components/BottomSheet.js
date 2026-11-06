"use client";

import { useRef, useState } from "react";
import {
  PHASE_LABELS,
  PHASE_DESCRIPTIONS,
  getRequirement,
  formatTarget,
} from "@/data/branches";
import {
  getWorkoutForPhase,
  PRESCRIPTION_DEFAULTS,
} from "@/data/workoutPrograms";
import { asArray } from "@/lib/dataWarnings";
import { MuscleGroupStrip } from "@/components/MuscleGroupStrip";
import PosterBackground from "@/components/PosterBackground";

const PARTIAL_HEIGHT = 520;

export default function BottomSheet({
  branch,
  phase,
  onClose,
  onStartWorkout,
}) {
  const [snap, setSnap] = useState("partial");
  const [dragOffset, setDragOffset] = useState(0);
  const [dragging, setDragging] = useState(false);
  const startY = useRef(0);

  const exercises = getWorkoutForPhase(branch?.id, phase?.phase);
  const sheetHeight =
    snap === "full" ? "90dvh" : `min(${PARTIAL_HEIGHT}px, 75dvh)`;
  const sheetTopOffset =
    snap === "full" ? "10dvh" : "calc(100% - min(520px, 75dvh))";
  const footerHeight = "calc(5.75rem + env(safe-area-inset-bottom))";
  const footerClearance = `calc(${footerHeight} + 1.5rem)`;
  const benchmark = asArray(phase?.movements).find((mv) => mv?.benchmark) ?? null;
  const requirement = getRequirement(branch?.id, phase?.phase);

  function onPointerDown(event) {
    startY.current = event.clientY;
    setDragging(true);
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function onPointerMove(event) {
    if (!dragging) return;
    setDragOffset(event.clientY - startY.current);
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

  function startWorkout() {
    onStartWorkout({ branchId: branch.id, phaseNumber: phase.phase });
  }

  return (
    <div className="fixed inset-0 z-50">
      <div
        className="absolute inset-0 bg-black/60"
        onClick={onClose}
        aria-hidden="true"
      />

      <div
        className={`absolute inset-x-0 bottom-0 mx-auto flex max-w-lg flex-col rounded-t-3xl border border-b-0 border-[#2a2000] bg-[#0a0700] shadow-[0_-8px_40px_rgba(212,175,55,0.08)] ${
          dragging ? "" : "transition-[top] duration-300 ease-out"
        }`}
        style={{
          top: `calc(${sheetTopOffset} + ${dragOffset}px)`,
        }}
      >
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <div
            className="flex shrink-0 cursor-grab touch-none justify-center py-3 active:cursor-grabbing"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
          >
            <div className="h-1.5 w-12 rounded-full bg-[#3d3000]" />
          </div>

          <div
            className="min-h-0 flex-1 overflow-y-auto px-6 pb-4"
            style={{ paddingBottom: footerClearance }}
          >
            <header className="flex items-start justify-between gap-4">
              <p className="min-w-0 flex-1 pr-2 text-xs font-semibold uppercase tracking-widest text-[#D4AF37]">
                {branch?.name ?? "Workout"} · Phase {phase?.phase}
                {phase?.phase === 6
                  ? " — The Skill"
                  : ` — ${PHASE_LABELS[phase?.phase] ?? "Training"}`}
              </p>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close phase overview"
                className="-mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#2a2000] text-[#b8a060] transition-colors active:bg-[#1a1400]"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  className="h-5 w-5"
                >
                  <path d="m6 6 12 12M18 6 6 18" />
                </svg>
              </button>
            </header>

            <h2 className="mt-4 text-2xl font-bold text-white">
              {benchmark?.name ?? "Phase overview"}
            </h2>
            <p className="mt-1 text-sm text-[#b8a060]">
              {PHASE_DESCRIPTIONS[phase?.phase]}
            </p>

            <section className="mt-4 rounded-xl border border-[#2a2000] bg-[#0d0900] p-4">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#8a7040]">
                Phase benchmark
              </p>
              <p className="mt-1 font-semibold text-white">
                {benchmark
                  ? `${benchmark.name} · ${formatTarget(benchmark)}`
                  : "No benchmark set for this phase yet."}
              </p>
              <p className="mt-2 text-xs text-[#8a7040]">
                {requirement
                  ? `Previous phase standard: ${requirement.name} · ${formatTarget(requirement)}`
                  : "No previous phase prerequisite — this is where the journey begins."}
              </p>
            </section>

            <section className="mt-5">
              <div className="flex items-end justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold uppercase tracking-widest text-[#8a7040]">
                    Guided phase workout
                  </h3>
                  <p className="mt-1 text-xs text-[#b8a060]">
                    {exercises.length} programmed{" "}
                    {exercises.length === 1 ? "movement" : "movements"} ·{" "}
                    {PRESCRIPTION_DEFAULTS.sets} sets each ·{" "}
                    {PRESCRIPTION_DEFAULTS.restSeconds}s rest
                  </p>
                </div>
              </div>

              <ol className="mt-3 space-y-2">
                {exercises.map((movement, index) => (
                  <li
                    key={movement.id ?? index}
                    className="relative isolate flex gap-3 overflow-hidden rounded-xl border border-[#2a2000] bg-[#0d0900] p-3"
                  >
                    <PosterBackground media={movement.media} />
                    <span className="relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#1a1400] text-xs font-semibold text-[#D4AF37]">
                      {index + 1}
                    </span>
                    <div className="relative z-10 min-w-0">
                      <p className="font-medium text-white">
                        {movement.name}
                        {movement.benchmark && (
                          <span className="ml-2 text-[10px] font-semibold uppercase tracking-wider text-[#D4AF37]">
                            Benchmark
                          </span>
                        )}
                      </p>
                      <p className="mt-1 text-xs text-[#b8a060]">
                        {movement.mode === "hold" ? "Hold" : "Reps"} · Phase
                        target: {formatTarget(movement)}
                      </p>
                      {movement.cue && (
                        <p className="mt-1 text-xs italic text-[#8a7040]">
                          {movement.cue}
                        </p>
                      )}
                      <MuscleGroupStrip
                        branchId={branch.id}
                        muscles={movement.muscles}

                        className="mt-2"
                      />
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          </div>
        </div>

        <footer
          className="fixed inset-x-0 bottom-0 z-[51] mx-auto w-full max-w-lg border-t border-[#2a2000] bg-[#0a0700] px-6 pt-3 pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-[0_-8px_24px_rgba(0,0,0,0.2)]"
          style={{ height: footerHeight }}
        >
          <button
            type="button"
            onClick={startWorkout}
            className="min-h-12 w-full rounded-xl bg-[#D4AF37] px-4 py-3.5 font-semibold text-black shadow-[0_0_20px_rgba(212,175,55,0.2)] transition active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37]"
          >
            Start guided workout
          </button>
          <p className="mt-2 text-center text-xs text-[#8a7040]">
            The workout will guide each set, rest period, and completion note.
          </p>
        </footer>
      </div>
    </div>
  );
}
