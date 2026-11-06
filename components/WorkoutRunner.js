"use client";

import { useEffect, useMemo, useState } from "react";
import { BRANCHES } from "@/data/branches";
import {
  getWorkoutForPhase,
  PRESCRIPTION_DEFAULTS,
} from "@/data/workoutPrograms";
import { useSessionStore } from "@/store/useSessionStore";
import VideoPanel from "@/components/VideoPanel";
import { MuscleGroupStrip } from "@/components/MuscleGroupStrip";
import { useSessionExitGuard } from "@/components/SessionExitGuard";

function formatClock(seconds) {
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  return `${minutes}:${String(remainder).padStart(2, "0")}`;
}

export default function WorkoutRunner({ branchId, phaseNumber, onClose }) {
  const branch = BRANCHES[branchId];
  const exercises = useMemo(
    () => getWorkoutForPhase(branchId, phaseNumber),
    [branchId, phaseNumber],
  );
  const logSet = useSessionStore((state) => state.logSet);
  const completeWorkout = useSessionStore((state) => state.completeWorkout);

  const [workoutId] = useState(
    () => `workout-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  );
  const [exerciseIndex, setExerciseIndex] = useState(0);
  const [setNumber, setSetNumber] = useState(1);
  const [isAdjustingReps, setIsAdjustingReps] = useState(false);
  const [adjustedReps, setAdjustedReps] = useState("");
  const [holdStartedAt, setHoldStartedAt] = useState(null);
  const [holdElapsedSeconds, setHoldElapsedSeconds] = useState(0);
  const [workoutNotes, setWorkoutNotes] = useState("");
  const [restRemaining, setRestRemaining] = useState(null);
  const [pendingAction, setPendingAction] = useState(null);
  const [setsLogged, setSetsLogged] = useState(0);
  const [finished, setFinished] = useState(false);
  const { registerSession, requestExit, completeSession } =
    useSessionExitGuard();

  useEffect(
    () =>
      registerSession({
        id: workoutId,
        title: finished ? "Workout needs finishing" : "Workout in progress",
        message: finished
          ? "Your logged sets are saved, but the workout summary and notes aren’t saved until you finish."
          : setsLogged > 0
            ? "Your logged sets will remain saved, but this guided workout won’t be marked complete."
            : "Leaving now will end this guided workout before it is complete.",
        confirmLabel: "Exit workout",
      }),
    [finished, registerSession, setsLogged, workoutId],
  );

  useEffect(() => {
    if (restRemaining === null || restRemaining <= 0) return undefined;
    const timer = setTimeout(
      () => setRestRemaining((remaining) => Math.max(0, remaining - 1)),
      1000,
    );
    return () => clearTimeout(timer);
  }, [restRemaining]);

  useEffect(() => {
    if (holdStartedAt === null) return undefined;
    const updateElapsed = () =>
      setHoldElapsedSeconds(Math.floor((Date.now() - holdStartedAt) / 1000));
    updateElapsed();
    const timer = setInterval(updateElapsed, 1000);
    return () => clearInterval(timer);
  }, [holdStartedAt]);

  const movement = exercises[exerciseIndex];
  const isHold = movement?.mode === "hold";
  const repRange =
    branchId === "core"
      ? (PRESCRIPTION_DEFAULTS.repRanges?.core ?? PRESCRIPTION_DEFAULTS.repRanges?.strength)
      : PRESCRIPTION_DEFAULTS.repRanges?.strength;
  // The catalog defines a proficiency target for every movement. Prescribe that
  // instead of a flat default, which contradicted the target shown beside it.
  const repTarget = movement?.target ?? repRange?.min ?? 8;
  const repTargetLabel = `${repTarget} ${repTarget === 1 ? "rep" : "reps"}${
    movement?.perSide ? " per side" : ""
  }`;
  const holdTarget =
    isHold && movement?.target != null
      ? movement.target
      : PRESCRIPTION_DEFAULTS.holdSeconds.min;
  const holdTargetLabel = `${holdTarget} sec${
    movement?.perSide ? " per side" : ""
  }`;
  const holdGoalReached = holdElapsedSeconds >= holdTarget;
  const prescribedSets = PRESCRIPTION_DEFAULTS.sets;

  function startRest(action = null) {
    setPendingAction(action);
    setRestRemaining(PRESCRIPTION_DEFAULTS.restSeconds);
  }

  function completeSet(metrics) {
    if (!movement) return;

    logSet({
      workoutId,
      movementId: movement.id,
      branchId,
      phase: phaseNumber,
      ...metrics,
      note: "",
    });
    setSetsLogged((count) => count + 1);
    setIsAdjustingReps(false);
    setAdjustedReps("");
    setHoldStartedAt(null);
    setHoldElapsedSeconds(0);

    if (setNumber < prescribedSets) {
      setSetNumber((number) => number + 1);
      startRest();
    } else {
      startRest(
        exerciseIndex < exercises.length - 1 ? "next-exercise" : "finish",
      );
    }
  }

  function logDefaultRepSet() {
    completeSet({ reps: repTarget, holdSeconds: null });
  }

  function beginRepAdjustment() {
    setAdjustedReps(String(repTarget));
    setIsAdjustingReps(true);
  }

  function logAdjustedRepSet() {
    const reps = Number(adjustedReps);
    if (!Number.isInteger(reps) || reps < 1) return;
    completeSet({ reps, holdSeconds: null });
  }

  function saveWorkoutNotes() {
    completeWorkout({
      id: workoutId,
      branchId,
      phase: phaseNumber,
      setCount: setsLogged,
      notes: workoutNotes,
    });
    completeSession(onClose);
  }

  function startHold() {
    setHoldElapsedSeconds(0);
    setHoldStartedAt(Date.now());
  }

  function stopHold() {
    if (holdStartedAt === null) return;
    const elapsedSeconds = Math.max(
      1,
      Math.floor((Date.now() - holdStartedAt) / 1000),
    );
    completeSet({ reps: null, holdSeconds: elapsedSeconds });
  }

  function advance() {
    if (pendingAction === "finish") {
      setFinished(true);
      return;
    }
    setExerciseIndex((index) => index + 1);
    setSetNumber(1);
    setIsAdjustingReps(false);
    setAdjustedReps("");
    setHoldStartedAt(null);
    setHoldElapsedSeconds(0);
    setPendingAction(null);
    setRestRemaining(null);
  }

  function skipRest() {
    setRestRemaining(0);
  }

  function extendRest() {
    setRestRemaining((remaining) =>
      Math.min((remaining ?? 0) + 30, PRESCRIPTION_DEFAULTS.maxRestSeconds),
    );
  }

  if (finished) {
    return (
      <div className="fixed inset-0 z-60 overflow-y-auto bg-[#050400] px-5 pb-[calc(2rem+env(safe-area-inset-bottom))] pt-6">
        <main className="mx-auto flex min-h-[85dvh] max-w-lg flex-col justify-center text-center">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full border border-[#D4AF37] text-3xl text-[#D4AF37] shadow-[0_0_36px_rgba(212,175,55,0.3)]">
            ✓
          </div>
          <p className="mt-6 text-xs font-bold uppercase tracking-[0.3em] text-[#D4AF37]">
            Workout complete
          </p>
          <h1 className="mt-3 text-3xl font-bold text-white">
            {branch?.name ?? branchId} · Phase {phaseNumber}
          </h1>
          <p className="mt-3 text-[#8a7040]">
            {setsLogged} {setsLogged === 1 ? "set" : "sets"} logged across{" "}
            {exercises.length} exercises.
          </p>
          <label className="mt-8 block text-left">
            <span className="mb-2 block text-xs font-semibold uppercase tracking-widest text-[#8a7040]">
              Workout notes · optional
            </span>
            <textarea
              rows={4}
              value={workoutNotes}
              onChange={(event) => setWorkoutNotes(event.target.value)}
              placeholder="Anything to remember about this workout?"
              className="w-full resize-y rounded-xl border border-[#3d3000] bg-[#1a1400] px-3 py-3 text-base text-white placeholder:text-[#5a4a20] focus:border-[#D4AF37] focus:outline-none"
            />
          </label>
          <button
            type="button"
            onClick={saveWorkoutNotes}
            className="mt-5 w-full rounded-xl bg-[#D4AF37] py-3.5 font-semibold text-black"
          >
            Save notes & finish
          </button>
        </main>
      </div>
    );
  }

  if (!movement) {
    return (
      <div className="fixed inset-0 z-60 overflow-y-auto bg-[#050400] px-5 pb-[calc(2rem+env(safe-area-inset-bottom))] pt-6">
        <main className="mx-auto flex min-h-[85dvh] max-w-lg flex-col justify-center text-center">
          <p className="text-xs font-bold uppercase tracking-[0.3em] text-[#D4AF37]">
            Workout unavailable
          </p>
          <h1 className="mt-3 text-2xl font-bold text-white">
            No movements configured
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#8a7040]">
            This phase doesn&apos;t have a programmed workout yet. Your coach can
            add movements in the workout program data.
          </p>
          <button
            type="button"
            onClick={onClose}
            className="mt-6 w-full rounded-xl bg-[#D4AF37] py-3.5 font-semibold text-black"
          >
            Back to phases
          </button>
        </main>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-60 overflow-y-auto bg-[#050400] px-5 pb-[calc(2rem+env(safe-area-inset-bottom))] pt-6">
      <main className="mx-auto max-w-lg">
        <header className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#D4AF37]">
              {branch?.name ?? branchId} workout
            </p>
            <p className="mt-1 text-xs text-[#8a7040]">
              Phase {phaseNumber} · Exercise {exerciseIndex + 1} of{" "}
              {exercises.length}
            </p>
          </div>
          <button
            type="button"
            aria-label="Close workout"
            onClick={() => requestExit(onClose)}
            className="rounded-full bg-[#1a1400] px-3 py-2 text-sm text-[#b8a060]"
          >
            ✕
          </button>
        </header>

        <div className="mt-5 h-1 rounded-full bg-[#2a2000]">
          <div
            className="h-full rounded-full bg-[#D4AF37] transition-all"
            style={{
              width: `${exercises.length ? ((exerciseIndex + 1) / exercises.length) * 100 : 0}%`,
            }}
          />
        </div>

        <VideoPanel title={movement.name} media={movement.media} />

        <section className="mt-4 rounded-2xl border border-[#2a2000] bg-[#0d0900] p-5">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#8a7040]">
            {movement.benchmark ? "Benchmark movement" : "Movement"}
          </p>
          <h1 className="mt-2 text-2xl font-bold text-white">
            {movement.name}
          </h1>
          {movement.cue && (
            <p className="mt-2 text-sm italic text-[#b8a060]">{movement.cue}</p>
          )}
          <MuscleGroupStrip
            branchId={branchId}
            muscles={movement.muscles}
            className="mt-4"
          />

          <div className="mt-5 grid grid-cols-2 gap-2">
            <div className="rounded-xl border border-[#2a2000] bg-[#0a0700] p-3">
              <p className="text-[10px] font-semibold uppercase tracking-widest text-[#8a7040]">
                Sets
              </p>
              <p className="mt-1 text-lg font-bold text-white">
                {prescribedSets} sets
              </p>
              <p className="mt-0.5 text-xs leading-snug text-[#b8a060]">
                {PRESCRIPTION_DEFAULTS.effort === "near-failure"
                  ? `near failure · ${PRESCRIPTION_DEFAULTS.repsInReserve} ${
                      PRESCRIPTION_DEFAULTS.repsInReserve === 1
                        ? "rep"
                        : "reps"
                    } in reserve (RIR)`
                  : "to technical failure"}
              </p>
            </div>
            <div className="rounded-xl border border-[#2a2000] bg-[#0a0700] p-3">
              <p className="text-[10px] font-semibold uppercase tracking-widest text-[#8a7040]">
                Rest
              </p>
              <p className="mt-1 text-lg font-bold text-white">
                {PRESCRIPTION_DEFAULTS.restSeconds}s
              </p>
            </div>
          </div>

          <p className="mt-3 text-xs text-[#8a7040]">
            {isHold
              ? `Hold ${holdTargetLabel}. The timer keeps counting until you stop the set.`
              : "Do the set, then log it — adjust the count if you did more or less."}
          </p>
        </section>

        {restRemaining !== null ? (
          <section className="mt-5 rounded-2xl border border-[#263241] bg-[#0b1018] p-5 text-center">
            {restRemaining > 0 ? (
              <>
                <p className="text-xs font-bold uppercase tracking-widest text-[#93c5fd]">
                  ↓ Rest timer · counting down
                </p>
                <p className="mt-2 text-5xl font-bold tabular-nums text-[#bfdbfe]">
                  {formatClock(restRemaining)}
                </p>
                <div className="mt-4 flex justify-center gap-2">
                  {restRemaining < PRESCRIPTION_DEFAULTS.maxRestSeconds && (
                    <button
                      type="button"
                      onClick={extendRest}
                      className="rounded-lg border border-[#263241] bg-[#0b1018] px-4 py-2 text-sm font-semibold text-[#bfdbfe] active:bg-[#172131]"
                    >
                      +30 sec
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={skipRest}
                    className="rounded-lg border border-[#263241] bg-[#0b1018] px-4 py-2 text-sm font-semibold text-[#bfdbfe] active:bg-[#172131]"
                  >
                    Skip rest
                  </button>
                </div>
              </>
            ) : pendingAction ? (
              <button
                type="button"
                onClick={advance}
                className="w-full rounded-xl bg-[#D4AF37] py-3 font-semibold text-black"
              >
                {pendingAction === "finish"
                  ? "Finish workout"
                  : "Next exercise"}
              </button>
            ) : (
              <div>
                <p className="font-semibold text-[#bfdbfe]">
                  Set {setNumber} of {prescribedSets} · Ready
                </p>
                <button
                  type="button"
                  onClick={() => setRestRemaining(null)}
                  className="mt-3 w-full rounded-xl border border-[#263241] py-3 font-semibold text-white active:bg-[#172131]"
                >
                  Continue to set {setNumber}
                </button>
              </div>
            )}
          </section>
        ) : isHold ? (
          <section
            className={`mt-5 space-y-4 rounded-2xl border bg-[#0d0900] p-5 text-center transition-colors duration-500 ${
              holdStartedAt !== null && holdGoalReached
                ? "border-emerald-700/60 shadow-[0_0_28px_rgba(52,211,153,0.16)]"
                : "border-[#3d3000]"
            }`}
          >
            <p className="text-xs font-semibold uppercase tracking-widest text-[#8a7040]">
              Set {setNumber} of {prescribedSets} · Hold
              {movement.perSide && " · per side"}
            </p>
            {holdStartedAt === null ? (
              <>
                <div className="rounded-xl border border-[#2a2000] bg-[#0a0700] px-4 py-5">
                  <p className="text-xs font-semibold uppercase tracking-widest text-[#8a7040]">
                    Hold target
                  </p>
                  <p className="mt-2 text-3xl font-bold text-white">
                    {holdTargetLabel}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={startHold}
                  className="w-full rounded-xl bg-[#D4AF37] py-3.5 font-semibold text-black"
                >
                  Start hold
                </button>
              </>
            ) : (
              <>
                <p
                  aria-live="polite"
                  className={`text-xs font-bold uppercase tracking-widest transition-colors duration-500 ${
                    holdGoalReached ? "text-emerald-800" : "text-[#D4AF37]"
                  }`}
                >
                  {holdGoalReached
                    ? "✓ Beginner goal reached · keep holding"
                    : "↑ Active hold · counting up"}
                </p>
                <p
                  aria-live="off"
                  className={`text-6xl font-bold tabular-nums transition-colors duration-500 ${
                    holdGoalReached ? "text-emerald-800" : "text-[#D4AF37]"
                  }`}
                >
                  {formatClock(holdElapsedSeconds)}
                </p>
                <p className="text-sm text-[#8a7040]">
                  {holdGoalReached
                    ? "Goal reached. Keep going with good form, then stop when you need to."
                    : "Keep holding with good form. The timer will not stop at the beginner goal."}
                </p>
                <button
                  type="button"
                  onClick={stopHold}
                  disabled={holdElapsedSeconds < 1}
                  className={`w-full rounded-xl py-3.5 font-semibold text-black transition-colors duration-500 disabled:opacity-40 ${
                    holdGoalReached ? "bg-emerald-200" : "bg-[#D4AF37]"
                  }`}
                >
                  {holdGoalReached ? "Goal reached · " : "Stop hold · "}log{" "}
                  {holdElapsedSeconds}s
                </button>
              </>
            )}
          </section>
        ) : (
          <section className="mt-5 space-y-4 rounded-2xl border border-[#3d3000] bg-[#0d0900] p-5 text-center">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#8a7040]">
              Set {setNumber} of {prescribedSets}
              {movement.perSide && " · per side"}
            </p>
            <div className="rounded-xl border border-[#2a2000] bg-[#0a0700] px-4 py-5">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#8a7040]">
                Set target
              </p>
              <p className="mt-2 text-3xl font-bold text-white">
                {repTargetLabel}
              </p>
            </div>
            {isAdjustingReps ? (
              <>
                <label className="block text-left">
                  <span className="mb-1 block text-xs font-semibold uppercase tracking-widest text-[#8a7040]">
                    Actual reps completed
                  </span>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    inputMode="numeric"
                    value={adjustedReps}
                    onChange={(event) => setAdjustedReps(event.target.value)}
                    className="w-full rounded-xl border border-[#3d3000] bg-[#1a1400] px-3 py-3 text-lg text-white focus:border-[#D4AF37] focus:outline-none"
                  />
                </label>
                <button
                  type="button"
                  onClick={logAdjustedRepSet}
                  disabled={
                    !Number.isInteger(Number(adjustedReps)) ||
                    Number(adjustedReps) < 1
                  }
                  className="w-full rounded-xl bg-[#D4AF37] py-3.5 font-semibold text-black disabled:bg-[#1a1400] disabled:text-[#5a4a20]"
                >
                  {adjustedReps
                    ? `Log ${adjustedReps} ${Number(adjustedReps) === 1 ? "rep" : "reps"}`
                    : "Log actual reps"}
                </button>
                <button
                  type="button"
                  onClick={() => setIsAdjustingReps(false)}
                  className="w-full rounded-xl py-2 text-sm font-semibold text-[#b8a060]"
                >
                  Cancel adjustment
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={logDefaultRepSet}
                  className="w-full rounded-xl bg-[#D4AF37] py-3.5 font-semibold text-black"
                >
                  Log set · {repTargetLabel}
                </button>
                <button
                  type="button"
                  onClick={beginRepAdjustment}
                  className="w-full rounded-xl border border-[#3d3000] py-3 font-semibold text-[#b8a060] active:bg-[#1a1400]"
                >
                  Log a different rep count
                </button>
              </>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
