"use client";

import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { BRANCHES } from "@/data/branches";
import { createId } from "@/lib/id";
import {
  initialRepEntry,
  isCompletedRepCount,
  lastLoggedRepCount,
  needsRepConfirmation,
} from "@/lib/repEntry";
import {
  playActionSound,
  playCelebrationSound,
  playRestCompleteSound,
} from "@/lib/sounds";
import {
  getWorkoutForPhase,
  PRESCRIPTION_DEFAULTS,
} from "@/data/workoutPrograms";
import { useSessionStore } from "@/store/useSessionStore";
import { useVisibleSession } from "@/lib/useVisibleSession";
import UndoToast from "@/components/UndoToast";
import GoldConfetti from "@/components/GoldConfetti";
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
  const removeSet = useSessionStore((state) => state.removeSet);
  const storedActiveWorkout = useSessionStore((state) => state.activeWorkout);
  const startActiveWorkout = useSessionStore((state) => state.startActiveWorkout);
  const updateActiveWorkout = useSessionStore((state) => state.updateActiveWorkout);
  const discardActiveWorkout = useSessionStore((state) => state.discardActiveWorkout);
  const loggedSets = useVisibleSession().sets;

  const restoredWorkout =
    storedActiveWorkout?.branchId === branchId &&
    storedActiveWorkout?.phase === phaseNumber
      ? storedActiveWorkout
      : null;
  const [workoutId] = useState(
    () => restoredWorkout?.workoutId ?? createId("workout"),
  );
  const [exerciseIndex, setExerciseIndex] = useState(
    () => restoredWorkout?.exerciseIndex ?? 0,
  );
  const [setNumber, setSetNumber] = useState(
    () => restoredWorkout?.setNumber ?? 1,
  );
  const [isEnteringReps, setIsEnteringReps] = useState(false);
  const [repsInput, setRepsInput] = useState("");
  const [repEntryWarning, setRepEntryWarning] = useState(false);
  const [holdStartedAt, setHoldStartedAt] = useState(null);
  const [holdElapsedSeconds, setHoldElapsedSeconds] = useState(0);
  const [workoutNotes, setWorkoutNotes] = useState("");
  const [restRemaining, setRestRemaining] = useState(null);
  const [restEndsAt, setRestEndsAt] = useState(
    () => restoredWorkout?.restEndsAt ?? null,
  );
  const [restTotalSeconds, setRestTotalSeconds] = useState(PRESCRIPTION_DEFAULTS.restSeconds);
  const [restStatusMessage, setRestStatusMessage] = useState("");
  const [pendingAction, setPendingAction] = useState(
    () => restoredWorkout?.pendingAction ?? null,
  );
  const [setsLogged, setSetsLogged] = useState(
    () => restoredWorkout?.setsLogged ?? 0,
  );
  const [finished, setFinished] = useState(false);
  const [activeSide, setActiveSide] = useState(() =>
    restoredWorkout?.side
      ?? (exercises[restoredWorkout?.exerciseIndex ?? 0]?.perSide ? "left" : null),
  );
  const [undoReceipt, setUndoReceipt] = useState(null);
  const undoingReceiptRef = useRef(null);
  const notesRef = useRef(null);
  const runnerRef = useRef(null);
  const repsInputRef = useRef(null);
  const repEntryTriggerRef = useRef(null);
  const entryScrollTopRef = useRef(0);
  const restoreRepEntryFocusRef = useRef(false);
  const { registerSession, requestExit, completeSession } =
    useSessionExitGuard();

  useEffect(
    () =>
      registerSession({
        id: workoutId,
        title: finished ? "Workout needs finishing" : "Workout in progress",
        message: finished
          ? "Your logged sets stay saved. Pausing keeps your workout position, but any unsaved completion notes will be lost if you leave. Ending clears only the unfinished workout."
          : setsLogged > 0
            ? "Pause to keep your place and return later. Ending the session keeps your logged sets but clears this unfinished workout."
            : "Pause to keep your place, or end the session if you started this workout by mistake.",
        exitActions: (leaveSession) => [
          { label: "Continue workout", variant: "primary" },
          { label: "Pause session", variant: "secondary", onSelect: leaveSession },
          {
            label: "End session",
            variant: "danger",
            onSelect: () => {
              discardActiveWorkout();
              leaveSession?.();
            },
          },
        ],
      }),
    [discardActiveWorkout, finished, registerSession, setsLogged, workoutId],
  );

  useEffect(() => {
    if (restEndsAt === null) return undefined;

    let completed = false;
    const syncRest = () => {
      const remaining = Math.max(0, Math.ceil((restEndsAt - Date.now()) / 1000));
      setRestRemaining(remaining);
      if (remaining > 0 || completed) return;
      completed = true;
      if (typeof window !== "undefined" && "navigator" in window && navigator.vibrate) {
        try {
          navigator.vibrate([200, 100, 200]);
        } catch {}
      }
      playRestCompleteSound();
      if (pendingAction) {
        setRestStatusMessage(
          pendingAction === "finish" ? "Rest complete. Finish workout when ready." : "Rest complete. Next exercise ready.",
        );
      } else {
        setRestStatusMessage(`Rest complete. Ready for set ${setNumber}.`);
        setRestEndsAt(null);
        setRestRemaining(null);
      }
    };

    syncRest();
    const interval = setInterval(syncRest, 250);
    const onVisible = () => {
      if (document.visibilityState === "visible") syncRest();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [restEndsAt, pendingAction, setNumber]);

  useEffect(() => {
    if (holdStartedAt === null) return undefined;
    const updateElapsed = () =>
      setHoldElapsedSeconds(Math.floor((Date.now() - holdStartedAt) / 1000));
    updateElapsed();
    const timer = setInterval(updateElapsed, 250);
    const onVisible = () => {
      if (document.visibilityState === "visible") updateElapsed();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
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
  const enteredRepsValid = isCompletedRepCount(repsInput);
  const enteredReps = enteredRepsValid ? Number(repsInput) : null;
  const repCountNeedsConfirmation = needsRepConfirmation(enteredReps, repTarget);
  const repSubmitLabel = !enteredRepsValid
    ? "Log actual reps"
    : repCountNeedsConfirmation && repEntryWarning
      ? `Log anyway · ${enteredReps} ${enteredReps === 1 ? "rep" : "reps"}`
      : `Log ${enteredReps} ${enteredReps === 1 ? "rep" : "reps"}`;
  const prescribedSets = PRESCRIPTION_DEFAULTS.sets;
  // A per-side set always begins on the left. Treat a cleared/unset activeSide
  // as left so the first prompt reads "Left side" for holds as well as reps.
  const effectiveSide = movement?.perSide
    ? activeSide === "right"
      ? "right"
      : "left"
    : null;
  const activeSideLabel =
    effectiveSide === "right"
      ? "Right side"
      : effectiveSide === "left"
        ? "Left side"
        : null;
  const restProgress =
    restTotalSeconds > 0 && restRemaining !== null
      ? Math.max(0, Math.min(1, restRemaining / restTotalSeconds))
      : 0;

  useEffect(() => {
    startActiveWorkout({
      workoutId,
      branchId,
      phase: phaseNumber,
      exerciseIndex,
      setNumber,
      side: activeSide,
      setsLogged,
      restEndsAt,
      pendingAction,
      startedAt:
        restoredWorkout?.startedAt ?? new Date().toISOString(),
    });
  }, [
    workoutId,
    branchId,
    phaseNumber,
    exerciseIndex,
    setNumber,
    activeSide,
    setsLogged,
    restEndsAt,
    pendingAction,
    restoredWorkout?.startedAt,
    startActiveWorkout,
  ]);

  useEffect(() => {
    if (!undoReceipt) return undefined;
    const receiptId = undoReceipt.id;
    const timer = window.setTimeout(() => {
      setUndoReceipt((current) => (current?.id === receiptId ? null : current));
    }, 8000);
    return () => window.clearTimeout(timer);
  }, [undoReceipt]);

  function startRest(action = null) {
    const seconds = PRESCRIPTION_DEFAULTS.restSeconds;
    setRestStatusMessage("");
    setPendingAction(action);
    setRestTotalSeconds(seconds);
    setRestRemaining(seconds);
    setRestEndsAt(Date.now() + seconds * 1000);
  }

  function logSideRecord(metrics, side = null) {
    if (!movement) return null;
    const record = logSet({
      workoutId,
      movementId: movement.id,
      branchId,
      phase: phaseNumber,
      ...metrics,
      side,
      note: "",
    });
    if (!record) return null;
    setUndoReceipt({ id: record.id, side });
    setSetsLogged((count) => count + 1);
    return record;
  }

  function finishSetPosition() {
    setIsEnteringReps(false);
    setRepsInput("");
    setRepEntryWarning(false);
    setHoldStartedAt(null);
    setHoldElapsedSeconds(0);
    setActiveSide(movement?.perSide ? "left" : null);

    if (setNumber < prescribedSets) {
      setSetNumber((number) => number + 1);
      startRest();
    } else {
      startRest(
        exerciseIndex < exercises.length - 1 ? "next-exercise" : "finish",
      );
    }
  }

  function undoLastLog() {
    if (!undoReceipt || undoingReceiptRef.current === undoReceipt.id) return;
    undoingReceiptRef.current = undoReceipt.id;
    playActionSound();
    removeSet(undoReceipt.id);
    setSetsLogged((count) => Math.max(0, count - 1));

    // Undoing the first side while the second side is still being entered
    // returns to the first side. Once a set position is finished, undo only
    // removes that record and never rewinds the rest timer or exercise order.
    if (
      movement?.perSide &&
      undoReceipt.side === "left" &&
      activeSide === "right"
    ) {
      setActiveSide("left");
      setRepsInput("");
      setRepEntryWarning(false);
      setHoldStartedAt(null);
      setHoldElapsedSeconds(0);
    }
    setUndoReceipt(null);
  }

  function beginRepEntry() {
    playActionSound();
    entryScrollTopRef.current = runnerRef.current?.scrollTop ?? 0;
    if (movement?.perSide && activeSide !== "right") setActiveSide("left");
    const lastLoggedReps = lastLoggedRepCount(loggedSets, movement.id);
    setRepsInput(
      initialRepEntry({
        lastLoggedReps,
        benchmark: Boolean(movement.benchmark),
        target: repTarget,
      }),
    );
    setRepEntryWarning(false);
    setIsEnteringReps(true);
  }

  function cancelRepEntry() {
    restoreRepEntryFocusRef.current = true;
    setIsEnteringReps(false);
    setRepsInput("");
    setRepEntryWarning(false);
  }

  function logEnteredRepSet() {
    if (!enteredRepsValid) return;
    if (repCountNeedsConfirmation && !repEntryWarning) {
      setRepEntryWarning(true);
      return;
    }
    playActionSound();
    if (movement?.perSide && activeSide !== "right") {
      logSideRecord({ reps: enteredReps, holdSeconds: null }, "left");
      setActiveSide("right");
      setRepsInput("");
      setRepEntryWarning(false);
      return;
    }
    logSideRecord(
      { reps: enteredReps, holdSeconds: null },
      movement?.perSide ? "right" : null,
    );
    finishSetPosition();
  }

  function saveWorkoutNotes() {
    playActionSound();
    completeWorkout({
      id: workoutId,
      branchId,
      phase: phaseNumber,
      setCount: setsLogged,
      notes: workoutNotes,
    });
    discardActiveWorkout();
    completeSession(onClose);
  }

  useEffect(() => {
    if (!finished) return;
    playCelebrationSound();
  }, [finished]);

  // The actual-reps panel is a fixed layer above the runner, so the screen
  // underneath keeps its layout and scroll position. Lock that position and
  // focus the field without letting the browser scroll the old card toward
  // the software keyboard.
  useLayoutEffect(() => {
    if (!isEnteringReps) {
      if (!restoreRepEntryFocusRef.current) return;
      restoreRepEntryFocusRef.current = false;
      repEntryTriggerRef.current?.focus({ preventScroll: true });
      return;
    }

    if (runnerRef.current) runnerRef.current.scrollTop = entryScrollTopRef.current;
    const input = repsInputRef.current;
    if (!input) return;
    input.focus({ preventScroll: true });
    input.select();
  }, [isEnteringReps]);

  useEffect(() => {
    if (!finished) return;
    const el = notesRef.current;
    if (!el) return;
    const maxHeight = 192; // ~12rem cap
    el.style.height = "auto";
    const nextHeight = Math.min(el.scrollHeight, maxHeight);
    el.style.height = `${Math.max(96, nextHeight)}px`; // min ~6rem
    el.style.overflowY = el.scrollHeight > maxHeight ? "auto" : "hidden";
  }, [finished, workoutNotes]);

  function startHold() {
    playActionSound();
    if (movement?.perSide && activeSide !== "right") setActiveSide("left");
    setHoldElapsedSeconds(0);
    setHoldStartedAt(Date.now());
  }

  function stopHold() {
    if (holdStartedAt === null) return;
    playActionSound();
    const elapsedSeconds = Math.max(
      1,
      Math.floor((Date.now() - holdStartedAt) / 1000),
    );
    const side = effectiveSide;
    logSideRecord({ reps: null, holdSeconds: elapsedSeconds }, side);
    if (side === "left") {
      setActiveSide("right");
      setHoldStartedAt(null);
      setHoldElapsedSeconds(0);
      return;
    }
    finishSetPosition();
  }

  function advance() {
    playActionSound();
    if (pendingAction === "finish") {
      setFinished(true);
      return;
    }
    const nextMovement = exercises[exerciseIndex + 1];
    setActiveSide(nextMovement?.perSide ? "left" : null);
    setExerciseIndex((index) => index + 1);
    setSetNumber(1);
    setIsEnteringReps(false);
    setRepsInput("");
    setRepEntryWarning(false);
    setHoldStartedAt(null);
    setHoldElapsedSeconds(0);
    setPendingAction(null);
    setRestEndsAt(null);
    setRestRemaining(null);
    setRestStatusMessage("");
  }

  function skipRest() {
    playActionSound();
    setRestStatusMessage("");
    setRestEndsAt(Date.now());
    setRestRemaining(0);
  }

  function extendRest() {
    setRestEndsAt((endsAt) => {
      if (endsAt === null) return endsAt;
      const remaining = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
      if (remaining >= PRESCRIPTION_DEFAULTS.maxRestSeconds) return endsAt;
      playActionSound();
      const nextRemaining = Math.min(
        remaining + 30,
        PRESCRIPTION_DEFAULTS.maxRestSeconds,
      );
      const nextEndsAt = Date.now() + nextRemaining * 1000;
      setRestTotalSeconds((total) => Math.max(total, nextRemaining));
      setRestRemaining(nextRemaining);
      return nextEndsAt;
    });
  }

  if (finished) {
    return (
      <div className="fixed inset-0 z-60 overflow-y-auto bg-[#050400] px-5 pb-[calc(var(--keyboard-reserve)+2rem+env(safe-area-inset-bottom))] pt-[calc(1.5rem+env(safe-area-inset-top))]">
        <GoldConfetti />
        <main className="mx-auto flex min-h-[calc(85svh-var(--keyboard-reserve))] max-w-lg flex-col justify-center text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-[#D4AF37] text-2xl text-[#D4AF37] shadow-[0_0_36px_rgba(212,175,55,0.3)] sm:h-20 sm:w-20 sm:text-3xl">
            ✓
          </div>
          <p className="mt-4 text-xs font-bold uppercase tracking-[0.3em] text-[#D4AF37] sm:mt-6">
            Workout complete
          </p>
          <h1 className="mt-2 text-3xl font-bold text-white sm:mt-3">
            {branch?.name ?? branchId} · Phase {phaseNumber}
          </h1>
          <p className="mt-2 text-[#8a7040] sm:mt-3">
            {setsLogged} {setsLogged === 1 ? "set" : "sets"} logged across{" "}
            {exercises.length} exercises.
          </p>
          <label className="mt-4 block text-left sm:mt-8">
            <span className="mb-2 block text-xs font-semibold uppercase tracking-widest text-[#8a7040]">
              Workout notes · optional
            </span>
            <textarea
              ref={notesRef}
              rows={2}
              value={workoutNotes}
              onChange={(event) => setWorkoutNotes(event.target.value)}
              placeholder="Anything to remember about this workout?"
              className="h-18 max-h-48 w-full resize-none overflow-y-auto rounded-xl border border-[#3d3000] bg-[#1a1400] px-3 py-3 text-base text-white placeholder:text-[#5a4a20] focus:border-[#D4AF37] focus:outline-none sm:h-32"
            />
          </label>
          <button
            type="button"
            onClick={saveWorkoutNotes}
            className="mt-3 w-full rounded-xl bg-[#D4AF37] py-3.5 font-semibold text-black sm:mt-5"
          >
            Save notes & finish
          </button>
        </main>
        {undoReceipt && (
          <UndoToast message="Logged." onUndo={undoLastLog} />
        )}
      </div>
    );
  }

  if (!movement) {
    return (
      <div className="fixed inset-0 z-60 overflow-y-auto bg-[#050400] px-5 pb-[calc(2rem+env(safe-area-inset-bottom))] pt-[calc(1.5rem+env(safe-area-inset-top))]">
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
            onClick={() => {
              discardActiveWorkout();
              onClose();
            }}
            className="mt-6 w-full rounded-xl bg-[#D4AF37] py-3.5 font-semibold text-black"
          >
            Back to phases
          </button>
        </main>
      </div>
    );
  }

  return (
    <div
      ref={runnerRef}
      className={`fixed inset-0 z-60 bg-[#050400] px-5 pb-[calc(var(--keyboard-reserve)+2rem+env(safe-area-inset-bottom))] pt-[calc(1.5rem+env(safe-area-inset-top))] ${
        isEnteringReps ? "overflow-hidden" : "overflow-y-auto"
      }`}
    >
      <main
        inert={isEnteringReps || undefined}
        aria-hidden={isEnteringReps || undefined}
        className="mx-auto max-w-lg"
      >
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

        {/* The demonstration always leads the workout. Actual-reps entry is
            rendered separately below as a fixed overlay so it never takes
            space in this column or moves the video and cards underneath. */}
        <div className="mt-4">
          <VideoPanel title={movement.name} media={movement.media} />
        </div>

        {restRemaining !== null ? (
          <section className="mt-5 rounded-2xl border border-[#263241] bg-[#0b1018] p-5 text-center">
            <p className="sr-only" aria-live="polite" aria-atomic="true">
              {restStatusMessage}
            </p>
            {restRemaining > 0 ? (
              <>
                <p className="text-xs font-bold uppercase tracking-widest text-[#93c5fd]">
                  ↓ Rest timer · counting down
                </p>
                <p
                  className="mt-2 text-5xl font-bold tabular-nums text-[#bfdbfe]"
                  aria-live="off"
                >
                  {formatClock(restRemaining)}
                </p>
                <div
                  className="mx-auto mt-4 h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-[#172131]"
                  role="progressbar"
                  aria-label="Rest time remaining"
                  aria-valuemin={0}
                  aria-valuemax={restTotalSeconds || PRESCRIPTION_DEFAULTS.restSeconds}
                  aria-valuenow={restRemaining}
                >
                  <div
                    className="h-full rounded-full bg-[#60a5fa] transition-[width] duration-300 ease-linear"
                    style={{ width: `${restProgress * 100}%` }}
                  />
                </div>
                <div className="mt-4 flex justify-center gap-2">
                  <button
                    type="button"
                    onClick={extendRest}
                    disabled={restRemaining >= PRESCRIPTION_DEFAULTS.maxRestSeconds}
                    aria-label="Add 30 seconds to rest timer"
                    className={`rounded-lg border px-4 py-2 text-sm font-semibold transition-opacity ${
                      restRemaining >= PRESCRIPTION_DEFAULTS.maxRestSeconds
                        ? "cursor-not-allowed border-[#1f2937] bg-[#0b1018] text-[#6b7280] opacity-50"
                        : "border-[#263241] bg-[#0b1018] text-[#bfdbfe] active:bg-[#172131]"
                    }`}
                  >
                    +30 sec
                  </button>
                  <button
                    type="button"
                    onClick={skipRest}
                    aria-label="Skip rest timer"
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
                  onClick={() => {
                    setRestEndsAt(null);
                    setRestRemaining(null);
                    setRestStatusMessage("");
                  }}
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
              {activeSideLabel ? ` · ${activeSideLabel}` : ""}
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
                {activeSideLabel && (
                  <p className="text-sm font-semibold text-[#D4AF37]">
                    {activeSide === "right"
                      ? "Left side logged. Now start your right-side hold."
                      : "Log one hold for each side."}
                  </p>
                )}
                <button
                  type="button"
                  onClick={startHold}
                  className="w-full rounded-xl bg-[#D4AF37] py-3.5 font-semibold text-black"
                >
                  {activeSideLabel ? `Start ${activeSideLabel.toLowerCase()} hold` : "Start hold"}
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
                  {activeSideLabel ? ` · ${activeSideLabel.toLowerCase()}` : ""}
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
            {movement.perSide && activeSide === "right" && (
              <p className="text-sm font-semibold text-[#D4AF37]">
                Left side logged. Now log your right side.
              </p>
            )}
            <button
              ref={repEntryTriggerRef}
              type="button"
              onClick={beginRepEntry}
              className="w-full rounded-xl bg-[#D4AF37] py-3.5 font-semibold text-black"
            >
              {movement.perSide
                ? `Log actual reps · ${activeSide === "right" ? "right" : "left"} side`
                : "Log actual reps"}
            </button>
          </section>
        )}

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
              : "Do the set, then log the reps you actually completed. The target is a guide, not a default."}
          </p>
        </section>

      </main>

      {isEnteringReps && (
        <>
          {/* The scrim and the sheet are fixed children of the runner's own
              stacking context. The runner underneath stays mounted, in place,
              and inert while the numeric entry layer is above it. */}
          <div
            aria-hidden="true"
            data-entry-backdrop="workout-reps"
            onClick={cancelRepEntry}
            className="fixed inset-0 z-[65] bg-black/65 backdrop-blur-[2px]"
          />
          <div
            data-entry-overlay="workout-reps"
            role="dialog"
            aria-modal="true"
            aria-labelledby="log-reps-title"
            className="pointer-events-none fixed inset-x-0 top-0 bottom-[calc(var(--keyboard-reserve)+env(safe-area-inset-bottom))] z-[70] flex items-center justify-center px-5 pb-3 pt-[calc(0.75rem+env(safe-area-inset-top))]"
          >
            <form
              data-entry-panel="workout-reps"
              onSubmit={(event) => {
                event.preventDefault();
                logEnteredRepSet();
              }}
              onKeyDown={(event) => {
                if (event.key === "Escape") {
                  event.preventDefault();
                  cancelRepEntry();
                }
              }}
              className="pointer-events-auto w-full max-w-lg rounded-2xl border border-[#D4AF37]/60 bg-[#0d0900] p-4 shadow-[0_24px_64px_rgba(0,0,0,0.8)]"
            >
              <div className="flex items-baseline justify-between gap-3">
                <label
                  id="log-reps-title"
                  htmlFor="completed-reps"
                  className="text-xs font-semibold uppercase tracking-widest text-[#D4AF37]"
                >
                  Actual reps completed
                  {activeSideLabel ? ` · ${activeSideLabel}` : ""}
                </label>
                <span className="shrink-0 text-xs text-[#8a7040]">
                  Set {setNumber} of {prescribedSets}
                </span>
              </div>
              {movement.perSide && activeSide === "right" && (
                <p role="status" className="mt-2 text-xs font-semibold text-[#D4AF37]">
                  Left side logged. Now enter the right side.
                </p>
              )}
              <p id="log-reps-target" className="mt-1.5 text-xs text-[#8a7040]">
                Set target:{" "}
                <span className="font-semibold text-[#D4AF37]">
                  {repTargetLabel}
                </span>
              </p>
              <input
                ref={repsInputRef}
                id="completed-reps"
                type="number"
                min="1"
                step="1"
                inputMode="numeric"
                enterKeyHint="done"
                aria-describedby="log-reps-target"
                value={repsInput}
                placeholder="Enter actual reps"
                onChange={(event) => {
                  setRepsInput(event.target.value);
                  setRepEntryWarning(false);
                }}
                className="mt-2 w-full rounded-xl border border-[#3d3000] bg-[#1a1400] px-3 py-3 text-lg text-white placeholder:text-[#5a4a20] focus:border-[#D4AF37] focus:outline-none"
              />
              {repEntryWarning && (
                <p
                  role="alert"
                  className="mt-2 text-xs leading-snug text-amber-300"
                >
                  That&apos;s more than 3× the set target. Double-check the
                  count, then submit again if it&apos;s correct.
                </p>
              )}
              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  onClick={cancelRepEntry}
                  className="rounded-xl border border-[#3d3000] px-4 py-3 text-sm font-semibold text-[#b8a060] active:bg-[#1a1400]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!enteredRepsValid}
                  className="flex-1 rounded-xl bg-[#D4AF37] py-3 font-semibold text-black disabled:bg-[#1a1400] disabled:text-[#5a4a20]"
                >
                  {repSubmitLabel}
                </button>
              </div>
            </form>
          </div>
        </>
      )}
      {undoReceipt && <UndoToast message="Logged." onUndo={undoLastLog} />}
    </div>
  );
}
