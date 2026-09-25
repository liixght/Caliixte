"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  PHASE_LABELS,
  PHASE_DESCRIPTIONS,
  getRequirement,
  formatTarget,
} from "@/data/branches";
import {
  useSessionStore,
  selectSetsFor,
  useHydrated,
} from "@/store/useSessionStore";
import { formatSetMetric } from "@/lib/progress";

const PARTIAL_HEIGHT = 440; // px visible in the partial (Apple Maps-style) state

const inputClass =
  "w-full rounded-xl border border-[#3d3000] bg-[#1a1400] px-3 py-2.5 text-white placeholder:text-[#5a4a20] focus:border-[#D4AF37] focus:outline-none";

function formatTime(iso) {
  return new Date(iso).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

/**
 * Apple Maps-style bottom sheet for one PHASE.
 * A row of chips selects which movement in the phase to log; the benchmark is first.
 *
 * Props:
 *  - branch:            branch object from data/branches
 *  - phase:             phase object { phase, movements[] }
 *  - initialMovementId: optional — which chip starts selected (defaults to benchmark)
 *  - onClose:           () => void
 */
export default function BottomSheet({
  branch,
  phase,
  initialMovementId,
  onClose,
}) {
  const movements = useMemo(
    () =>
      [...phase.movements].sort(
        (a, b) => (b.benchmark ? 1 : 0) - (a.benchmark ? 1 : 0),
      ),
    [phase],
  );
  const benchmark = movements[0];

  const [movementId, setMovementId] = useState(
    initialMovementId && movements.some((mv) => mv.id === initialMovementId)
      ? initialMovementId
      : benchmark.id,
  );
  const movement = movements.find((mv) => mv.id === movementId) ?? benchmark;

  const [snap, setSnap] = useState("partial"); // "partial" | "full"
  const [dragOffset, setDragOffset] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [logged, setLogged] = useState(false);
  const [reps, setReps] = useState("");
  const [hold, setHold] = useState("");
  const [note, setNote] = useState("");
  const startY = useRef(0);
  const loggedTimer = useRef(null);

  const hydrated = useHydrated();
  const logSetToStore = useSessionStore((s) => s.logSet);
  const removeSet = useSessionStore((s) => s.removeSet);
  // Select the stable `sets` reference and derive; a selector that filters/sorts
  // returns a new array each call, which useSyncExternalStore treats as an
  // infinite stream of changes.
  const sets = useSessionStore((s) => s.sets);
  const history = useMemo(
    () => selectSetsFor(movement.id)({ sets }),
    [sets, movement.id],
  );
  const lastSet = history[0] ?? null;

  useEffect(() => () => clearTimeout(loggedTimer.current), []);

  const requirement = getRequirement(branch.id, phase.phase);
  const isHold = movement.mode === "hold";
  const isSkill = phase.phase === 6;

  function selectMovement(id) {
    setMovementId(id);
    setReps("");
    setHold("");
    setNote("");
    setLogged(false);
  }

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

  function confirmLogged() {
    setLogged(true);
    clearTimeout(loggedTimer.current);
    loggedTimer.current = setTimeout(() => setLogged(false), 2000);
  }

  const repsNum = reps === "" ? null : Number(reps);
  const holdNum = hold === "" ? null : Number(hold);
  const canLog =
    (repsNum !== null && repsNum > 0) || (holdNum !== null && holdNum > 0);

  function write(values) {
    logSetToStore({
      movementId: movement.id,
      branchId: branch.id,
      phase: phase.phase,
      ...values,
    });
    confirmLogged();
  }

  function logSet(e) {
    e.preventDefault();
    if (!canLog) return;
    write({ reps: repsNum, holdSeconds: holdNum, note });
    setReps("");
    setHold("");
    setNote("");
  }

  function repeatLast() {
    if (!lastSet) return;
    write({
      reps: lastSet.reps,
      holdSeconds: lastSet.holdSeconds,
      note: lastSet.note,
    });
  }

  const baseTranslate =
    snap === "full" ? "0px" : `calc(100% - ${PARTIAL_HEIGHT}px)`;

  const field = (kind) => {
    const hold_ = kind === "hold";
    return (
      <label className="block">
        <span className="mb-1 block text-xs font-semibold uppercase tracking-widest text-[#8a7040]">
          {hold_ ? "Hold (sec)" : "Reps"}
          {movement.perSide && (hold_ ? isHold : !isHold) ? " / side" : ""}
        </span>
        <input
          type="number"
          inputMode="numeric"
          min="0"
          placeholder={(hold_ ? isHold : !isHold) ? "0" : "—"}
          value={hold_ ? hold : reps}
          onChange={(e) => (hold_ ? setHold : setReps)(e.target.value)}
          className={inputClass}
        />
      </label>
    );
  };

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
        className={`absolute inset-x-0 bottom-0 mx-auto flex h-[90dvh] max-w-lg flex-col rounded-t-3xl border border-b-0 border-[#2a2000] bg-[#0a0700] shadow-[0_-8px_40px_rgba(212,175,55,0.08)] ${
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

        <div className="flex-1 overflow-y-auto px-6 pb-[calc(2.5rem+env(safe-area-inset-bottom))]">
          {/* Phase header */}
          <div className="flex items-start justify-between gap-4">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#D4AF37]">
              {branch.name} · Phase {phase.phase} —{" "}
              {isSkill ? "The Skill" : PHASE_LABELS[phase.phase]}
            </p>
            <button
              onClick={onClose}
              aria-label="Close"
              className="-mt-1 rounded-full bg-[#1a1400] px-3 py-1 text-sm text-[#b8a060]"
            >
              ✕
            </button>
          </div>

          {/* Movement chips — benchmark first */}
          <div className="-mx-6 mt-3 flex gap-2 overflow-x-auto px-6 pb-1 [scrollbar-width:none]">
            {movements.map((mv) => {
              const active = mv.id === movement.id;
              return (
                <button
                  key={mv.id}
                  type="button"
                  onClick={() => selectMovement(mv.id)}
                  aria-pressed={active}
                  className={`shrink-0 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${
                    active
                      ? "border-[#D4AF37] bg-[#D4AF37] text-black"
                      : mv.benchmark
                        ? "border-[#D4AF37]/50 text-[#D4AF37]"
                        : "border-[#3d3000] text-[#b8a060]"
                  }`}
                >
                  {mv.benchmark && <span aria-hidden="true">★ </span>}
                  {mv.name}
                </button>
              );
            })}
          </div>

          {/* Selected movement */}
          <h2 className="mt-4 text-2xl font-bold text-white">
            {movement.name}
          </h2>
          <p className="mt-1 text-sm text-[#b8a060]">
            Target: <span className="text-white">{formatTarget(movement)}</span>
            {movement.loadPercentBW != null && (
              <>
                {" "}
                · Load:{" "}
                <span className="text-white">
                  +{movement.loadPercentBW}% bodyweight
                </span>
              </>
            )}
            {movement.benchmark ? (
              <span className="text-[#D4AF37]">
                {" "}
                · Benchmark — unlocks the next phase
              </span>
            ) : (
              <span className="text-[#5a4a20]"> · Variation</span>
            )}
          </p>
          {movement.cue && (
            <p className="mt-2 text-sm italic text-[#8a7040]">{movement.cue}</p>
          )}
          <p className="mt-2 text-xs text-[#5a4a20]">
            {requirement ? (
              <>
                Phase requires: Phase {phase.phase - 1} — {requirement.name} at{" "}
                {formatTarget(requirement)}
              </>
            ) : (
              <>Phase requires: nothing — this is where the journey begins.</>
            )}
          </p>

          {/* Repeat last set — the fastest path on the gym floor */}
          {hydrated && lastSet && (
            <button
              type="button"
              onClick={repeatLast}
              className="mt-5 w-full rounded-xl bg-[#D4AF37] py-3 text-center font-semibold text-black shadow-[0_0_20px_rgba(212,175,55,0.3)] transition-colors duration-200 active:brightness-90"
            >
              {logged
                ? "✓ Set logged"
                : `Repeat last set · ${formatSetMetric(lastSet, movement.mode)}`}
            </button>
          )}

          {/* Log a set */}
          <form
            onSubmit={logSet}
            className={hydrated && lastSet ? "mt-3" : "mt-5"}
          >
            <div className="grid grid-cols-2 gap-3">
              {isHold ? field("hold") : field("reps")}
              {isHold ? field("reps") : field("hold")}
            </div>
            <input
              type="text"
              placeholder="Note — band, weight, how it felt…"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className={`${inputClass} mt-3`}
            />
            <button
              type="submit"
              disabled={!canLog && !logged}
              className={`mt-3 w-full rounded-xl py-3 text-center font-semibold transition-colors duration-200 ${
                logged && !lastSet
                  ? "bg-[#D4AF37] text-black"
                  : canLog
                    ? "border border-[#D4AF37]/60 bg-[#1a1400] text-white active:bg-[#2a2000]"
                    : "border border-[#2a2000] bg-[#0d0900] text-[#5a4a20]"
              }`}
            >
              {logged && !lastSet ? "✓ Set logged" : "Log set"}
            </button>
          </form>

          {/* History for this movement */}
          <div className="mt-8 border-t border-[#2a2000] pt-6">
            <h3 className="text-sm font-semibold uppercase tracking-widest text-[#8a7040]">
              Logged sets{" "}
              {hydrated && history.length > 0 && (
                <span className="text-[#D4AF37]">· {history.length}</span>
              )}
            </h3>
            {!hydrated || history.length === 0 ? (
              <p className="mt-2 text-sm text-[#5a4a20]">
                Nothing logged yet for {movement.name.toLowerCase()}.
              </p>
            ) : (
              <ul className="mt-3 space-y-2">
                {history.map((s) => (
                  <li
                    key={s.id}
                    className="flex items-start justify-between gap-3 rounded-xl border border-[#2a2000] bg-[#0d0900] px-3 py-2"
                  >
                    <div className="min-w-0">
                      <p className="text-sm text-white">
                        {formatSetMetric(s, movement.mode)}
                      </p>
                      {s.note && (
                        <p className="mt-0.5 truncate text-xs text-[#b8a060]">
                          {s.note}
                        </p>
                      )}
                      <p className="mt-0.5 text-[11px] text-[#5a4a20]">
                        {formatTime(s.loggedAt)}
                      </p>
                    </div>
                    <button
                      onClick={() => removeSet(s.id)}
                      aria-label="Remove set"
                      className="shrink-0 px-1 text-[#5a4a20] active:text-[#D4AF37]"
                    >
                      ✕
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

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
