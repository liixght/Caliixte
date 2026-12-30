"use client";

import { useEffect, useRef, useState } from "react";
import { useHydrated, useSessionStore } from "@/store/useSessionStore";
import { useVisibleSession } from "@/lib/useVisibleSession";
import { useSessionExitGuard } from "@/components/SessionExitGuard";
import UndoToast from "@/components/UndoToast";
import { isStaleFitnessSession } from "@/lib/sessionStatus";
import { FITNESS_ACTIVITIES, FITNESS_WORKOUTS } from "@/data/fitness";
import { asArray } from "@/lib/dataWarnings";
import PosterBackground from "@/components/PosterBackground";
import VideoPanel from "@/components/VideoPanel";
import {
  playActionSound,
  playCelebrationSound,
  playCountdownSound,
  playWorkSound,
  playIntervalRestSound,
  soundsAreEnabled,
} from "@/lib/sounds";
import {
  intervalAt,
  workoutTimeline,
  workoutTimelineDuration,
} from "@/lib/fitnessTimeline";

function elapsedMilliseconds(run, now) {
  return (
    run.elapsedMs +
    (run.segmentStartedAt === null
      ? 0
      : Math.max(0, now - run.segmentStartedAt))
  );
}

function formatDuration(totalSeconds) {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const clock = [minutes, seconds]
    .map((part) => String(part).padStart(2, "0"))
    .join(":");
  return hours ? `${hours}:${clock}` : clock;
}

function formatRunDate(value) {
  return new Intl.DateTimeFormat(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}

function activityName(activityType) {
  if (activityType === "run") return "Run";
  if (activityType === "jog") return "Jog";
  return (
    asArray(FITNESS_ACTIVITIES).find((activity) => activity?.id === activityType)?.name ??
    "Fitness"
  );
}

function workoutForSession(session) {
  if (!session?.workoutId) return null;
  return asArray(FITNESS_WORKOUTS[session.activityType]).find(
    (workout) => workout?.id === session.workoutId,
  );
}

function EquipmentList({ items }) {
  const equipment = asArray(items);
  if (equipment.length === 0) return null;
  return (
    <div className="mt-3">
      <p className="text-xs font-semibold uppercase tracking-widest text-[#8a7040]">
        Equipment required
      </p>
      <ul className="mt-2 flex flex-wrap gap-2">
        {equipment.map((item) => (
          <li
            key={item}
            className="rounded-full border border-[#3d3000] bg-[#1a1400] px-3 py-1.5 text-xs text-[#b8a060]"
          >
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function FitnessPage() {
  const hydrated = useHydrated();
  const activeRun = useSessionStore((state) => state.activeRun);
  const runs = useVisibleSession().runs;
  const startRun = useSessionStore((state) => state.startRun);
  const pauseRun = useSessionStore((state) => state.pauseRun);
  const resumeRun = useSessionStore((state) => state.resumeRun);
  const finishRun = useSessionStore((state) => state.finishRun);
  const removeRun = useSessionStore((state) => state.removeRun);
  const restoreRun = useSessionStore((state) => state.restoreRun);
  const discardActiveRun = useSessionStore((state) => state.discardActiveRun);
  const [undoReceipt, setUndoReceipt] = useState(null);
  const { registerSession, requestConfirmation } = useSessionExitGuard();
  const [now, setNow] = useState(0);
  const [selectedActivityId, setSelectedActivityId] = useState(null);
  const [preparingWorkout, setPreparingWorkout] = useState(null);
  const [preparationCountdown, setPreparationCountdown] = useState(null);
  const activeRunId = activeRun?.id;
  const activeRunType = activeRun?.activityType;
  const isSessionPaused = activeRun?.segmentStartedAt === null;
  const segmentStartedAt = activeRun?.segmentStartedAt;
  const activeWorkout = workoutForSession(activeRun);
  const selectedActivity = asArray(FITNESS_ACTIVITIES).find(
    (activity) => activity?.id === selectedActivityId,
  );
  const activeRunnerOpen =
    Boolean(activeRun) && selectedActivityId === activeRun.activityType;
  const completedCelebrationRef = useRef(false);
  const lastIntervalKeyRef = useRef(null);
  const lastCountdownSecondRef = useRef(null);
  const preparingActivity = asArray(FITNESS_ACTIVITIES).find(
    (activity) => activity?.id === preparingWorkout?.activityId,
  );
  const preparingWorkoutConfig = asArray(
    FITNESS_WORKOUTS[preparingWorkout?.activityId],
  ).find((workout) => workout?.id === preparingWorkout?.workoutId);
  const featuredActivity = asArray(FITNESS_ACTIVITIES)[0];

  const wakeLockRef = useRef(null);

  useEffect(() => {
    if (!activeRunId) {
      if (wakeLockRef.current) {
        wakeLockRef.current.release().catch(() => {});
        wakeLockRef.current = null;
      }
      return undefined;
    }

    if (isSessionPaused) {
      if (wakeLockRef.current) {
        wakeLockRef.current.release().catch(() => {});
        wakeLockRef.current = null;
      }
      return undefined;
    }

    let disposed = false;
    const requestWakeLock = async () => {
      if (disposed || wakeLockRef.current || typeof navigator === "undefined") return;
      if (!navigator.wakeLock?.request) return;
      try {
        wakeLockRef.current = await navigator.wakeLock.request("screen");
      } catch {}
    };

    requestWakeLock();
    const onVisible = () => {
      if (document.visibilityState === "visible") requestWakeLock();
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      disposed = true;
      document.removeEventListener("visibilitychange", onVisible);
      if (wakeLockRef.current) {
        wakeLockRef.current.release().catch(() => {});
        wakeLockRef.current = null;
      }
    };
  }, [activeRunId, isSessionPaused]);

  useEffect(() => {
    if (!activeRunId) return undefined;
    return registerSession({
      id: `fitness-${activeRunId}`,
      title: `${activityName(activeRunType)} session in progress`,
      message: isSessionPaused
        ? "This session is paused and will stay saved if you leave Fitness."
        : "The timer will keep running if you leave Fitness. Return here to pause or finish the session.",
      confirmLabel: "Leave session",
    });
  }, [activeRunId, activeRunType, isSessionPaused, registerSession]);

  useEffect(() => {
    if (
      !activeRunId ||
      segmentStartedAt === null ||
      segmentStartedAt === undefined
    ) {
      return undefined;
    }

    const updateClock = () => setNow(Date.now());
    const onVisible = () => {
      if (document.visibilityState === "visible") updateClock();
    };
    const initialUpdate = window.setTimeout(updateClock, 0);
    const interval = window.setInterval(updateClock, 1000);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearTimeout(initialUpdate);
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [activeRunId, segmentStartedAt]);

  useEffect(() => {
    if (preparationCountdown === null) return undefined;

    const timer = window.setTimeout(() => {
      if (preparationCountdown === 1) {
        if (preparingWorkout) {
          setSelectedActivityId(preparingWorkout.activityId);
          startRun(preparingWorkout.activityId, preparingWorkout.workoutId);
          setPreparingWorkout(null);
        }
        setPreparationCountdown(null);
      } else {
        setPreparationCountdown((countdown) =>
          countdown === null ? null : countdown - 1,
        );
      }
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [preparationCountdown, preparingWorkout, startRun]);

  const staleSession = isStaleFitnessSession(activeRun, now || undefined);
  const currentSeconds = activeRun
    ? Math.floor(elapsedMilliseconds(activeRun, now) / 1000)
    : 0;
  const intervalTimeline = activeWorkout ? workoutTimeline(activeWorkout) : [];
  const intervalDuration = workoutTimelineDuration(intervalTimeline);
  const currentInterval = intervalAt(intervalTimeline, currentSeconds);
  const isIntervalWorkout = intervalTimeline.length > 0;
  const isWorkoutComplete =
    isIntervalWorkout &&
    (currentInterval === null || currentSeconds >= intervalDuration);
  const isRestInterval = currentInterval?.type === "rest";

  useEffect(() => {
    if (!activeRun || isWorkoutComplete || !currentInterval) {
      lastIntervalKeyRef.current = null;
      lastCountdownSecondRef.current = null;
      return;
    }

    const intervalKey = `${currentInterval.round}-${currentInterval.movementNumber}-${currentInterval.type}`;
    if (lastIntervalKeyRef.current !== intervalKey) {
      lastIntervalKeyRef.current = intervalKey;
      if (soundsAreEnabled()) {
        if (currentInterval.type === "rest") playIntervalRestSound();
        else playWorkSound();
        if (typeof navigator !== "undefined" && navigator.vibrate) {
          try {
            navigator.vibrate(currentInterval.type === "rest" ? [120, 60, 120] : [180]);
          } catch {}
        }
      }
    }

    const remaining = currentInterval.remainingSeconds;
    if (remaining <= 3 && remaining >= 1) {
      if (lastCountdownSecondRef.current !== remaining) {
        lastCountdownSecondRef.current = remaining;
        playCountdownSound();
        if (typeof navigator !== "undefined" && navigator.vibrate) {
          try {
            navigator.vibrate(70);
          } catch {}
        }
      }
    } else {
      lastCountdownSecondRef.current = null;
    }
  }, [activeRun, currentInterval, isWorkoutComplete]);

  useEffect(() => {
    if (isWorkoutComplete && !isSessionPaused) pauseRun();
  }, [isSessionPaused, isWorkoutComplete, pauseRun]);

  useEffect(() => {
    if (isWorkoutComplete && !completedCelebrationRef.current) {
      completedCelebrationRef.current = true;
      playCelebrationSound();
    }
    if (!isWorkoutComplete) {
      completedCelebrationRef.current = false;
    }
  }, [isWorkoutComplete]);

  useEffect(() => {
    if (!undoReceipt) return undefined;
    const receiptId = undoReceipt.id;
    const timer = window.setTimeout(() => {
      setUndoReceipt((current) => (current?.id === receiptId ? null : current));
    }, 8000);
    return () => window.clearTimeout(timer);
  }, [undoReceipt]);

  function beginRun(activityType) {
    if (!hydrated || activeRun) return;
    playActionSound();
    setSelectedActivityId(activityType);
    startRun(activityType);
  }

  function beginWorkout(activity, workout) {
    if (!hydrated || activeRun) return;
    playActionSound();
    setPreparingWorkout({ activityId: activity.id, workoutId: workout.id });
    setPreparationCountdown(null);
  }

  function finishSession() {
    playActionSound();
    const record = finishRun();
    if (record) {
      setUndoReceipt({ id: record.id, message: "Logged." });
    }
    setSelectedActivityId(null);
  }

  function deleteRun(run) {
    playActionSound();
    removeRun(run.id);
    setUndoReceipt({ id: run.id, message: "Deleted." });
  }

  function undoRunChange() {
    if (!undoReceipt) return;
    playActionSound();
    // "Logged. Undo" tombstones the just-finished run; "Deleted. Undo" lifts
    // the tombstone from the run the athlete removed from history.
    if (undoReceipt.message === "Logged.") removeRun(undoReceipt.id);
    else restoreRun(undoReceipt.id);
    setUndoReceipt(null);
  }

  function discardSession() {
    requestConfirmation({
      eyebrow: "Discard workout",
      title: "Discard this session?",
      message:
        "This session will be discarded without saving. Your previously completed sessions will remain in your history.",
      confirmLabel: "Discard session",
      cancelLabel: "Keep session",
      danger: true,
      onConfirm: () => {
        playActionSound();
        discardActiveRun();
        setSelectedActivityId(null);
      },
    });
  }

  if (
    preparingWorkout &&
    preparingActivity &&
    preparingWorkoutConfig &&
    !activeRun
  ) {
    const exercises = asArray(preparingWorkoutConfig.exercises);
    const firstExercise = exercises[0];

    return (
      <main className="mx-auto min-h-dvh max-w-lg px-5 pb-32 pt-[calc(1.5rem+env(safe-area-inset-top))]">
        <header>
          <button
            type="button"
            onClick={() => {
              setPreparationCountdown(null);
              setPreparingWorkout(null);
            }}
            className="rounded-full border border-[#2a2000] px-3 py-2 text-sm font-semibold text-[#D4AF37]"
          >
            ‹ Back to workouts
          </button>
          <p className="mt-5 text-xs font-semibold uppercase tracking-widest text-[#D4AF37]">
            Get ready · {preparingActivity.name}
          </p>
          <h1 className="mt-1 text-2xl font-bold text-white">
            {preparingWorkoutConfig.name}
          </h1>
          {preparingWorkoutConfig.format?.label && (
            <p className="mt-2 text-sm font-semibold text-[#b8a060]">
              {preparingWorkoutConfig.format.label}
            </p>
          )}
        </header>

        {preparationCountdown === null ? (
          <>
            <button
              type="button"
              onClick={() => {
                playActionSound();
                setPreparationCountdown(5);
              }}
              className="mt-5 min-h-14 w-full rounded-xl bg-[#D4AF37] px-4 py-4 text-base font-bold text-black shadow-[0_0_20px_rgba(212,175,55,0.2)] active:opacity-80"
            >
              Start workout
            </button>
            <EquipmentList items={preparingWorkoutConfig.equipment} />
            <p className="mt-4 text-sm leading-relaxed text-[#b8a060]">
              {preparingWorkoutConfig.guidance}
            </p>
            <aside className="mt-4 rounded-xl border border-amber-700/40 bg-amber-950/20 p-4">
              <p className="text-xs font-semibold uppercase tracking-widest text-amber-300">
                Safety reminder
              </p>
              <p className="mt-2 text-sm leading-relaxed text-[#b8a060]">
                {preparingActivity.safetyNote}
              </p>
            </aside>
            {firstExercise && (
              <section className="mt-5 rounded-2xl border border-[#2a2000] bg-[#0d0900] p-4">
                <p className="text-xs font-semibold uppercase tracking-widest text-[#8a7040]">
                  First movement · 1 of {exercises.length}
                </p>
                <h2 className="mt-2 text-lg font-semibold text-white">
                  {firstExercise.name}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#b8a060]">
                  {firstExercise.cue}
                </p>
                <VideoPanel
                  title={firstExercise.name}
                  media={firstExercise.media}
                />
              </section>
            )}
          </>
        ) : (
          <section
            aria-live="polite"
            className="mt-8 rounded-2xl border border-[#3d3000] bg-[#0d0900] p-6 text-center"
          >
            <p className="text-xs font-bold uppercase tracking-widest text-[#D4AF37]">
              Starting in…
            </p>
            <p className="mt-3 text-7xl font-bold tabular-nums text-[#D4AF37]">
              {preparationCountdown}
            </p>
            <p className="mt-2 text-sm text-[#b8a060]">
              Get into position and prepare your equipment.
            </p>
            <button
              type="button"
              onClick={() => setPreparationCountdown(null)}
              className="mt-5 rounded-xl border border-[#3d3000] px-4 py-3 text-sm font-semibold text-[#b8a060]"
            >
              Cancel countdown
            </button>
          </section>
        )}
      </main>
    );
  }

  if (activeRunnerOpen) {
    const isRunOrJog = activeRunType === "run" || activeRunType === "jog";
    const fitnessActivity = asArray(FITNESS_ACTIVITIES).find(
      (activity) => activity?.id === activeRunType,
    );

    return (
      <main className="mx-auto min-h-dvh max-w-lg px-5 pb-32 pt-[calc(1.5rem+env(safe-area-inset-top))]">
        <header className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setSelectedActivityId(null)}
            className="rounded-full border border-[#2a2000] px-3 py-2 text-sm font-semibold text-[#D4AF37]"
          >
            ‹ Fitness
          </button>
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-[#8a7040]">
              Active Session
            </p>
            <h1 className="text-xl font-bold text-white">
              {activeWorkout?.name ?? activityName(activeRunType)}
            </h1>
          </div>
        </header>

        <section
          className={`mt-5 rounded-2xl border p-5 ${
            isRestInterval
              ? "border-[#263241] bg-[#0b1018]"
              : "border-[#3d3000] bg-[#0d0900]"
          }`}
          aria-label={`${activityName(activeRunType)} session controls`}
        >
          <p
            className={`text-xs font-semibold uppercase tracking-widest ${
              isRestInterval ? "text-[#93c5fd]" : "text-[#8a7040]"
            }`}
          >
            {activityName(activeRunType)} session
            {isWorkoutComplete
              ? " · Complete"
              : isSessionPaused
                ? " · Paused"
                : " · Active"}
          </p>
          <p
            aria-live="off"
            className={`mt-4 text-center text-6xl font-bold tabular-nums tracking-tight ${
              isRestInterval ? "text-[#bfdbfe]" : "text-[#D4AF37]"
            }`}
          >
            {formatDuration(
              isIntervalWorkout
                ? (currentInterval?.remainingSeconds ?? 0)
                : currentSeconds,
            )}
          </p>
          {staleSession && (
            <aside
              role="alert"
              data-stale-fitness-session
              className="mt-4 rounded-xl border border-amber-700/60 bg-amber-950/20 p-3 text-left"
            >
              <p className="text-sm font-semibold text-amber-200">
                Finish or discard this session
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#b8a060]">
                This session is over 6 hours old. Finish it to save elapsed time,
                or discard it so you can start another session.
              </p>
            </aside>
          )}
          <p
            className={`mt-2 text-center text-xs ${
              isRestInterval ? "text-[#93c5fd]" : "text-[#8a7040]"
            }`}
          >
            {isWorkoutComplete
              ? "All intervals complete"
              : isIntervalWorkout
                ? currentInterval?.type === "rest"
                  ? "Recovery · next exercise follows automatically"
                  : "Work interval"
                : "Elapsed time"}
          </p>
          <div className="mt-6 grid grid-cols-2 gap-2">
            {isWorkoutComplete ? (
              <button
                type="button"
                disabled
                className="min-h-12 rounded-xl border border-[#3d3000] px-4 py-3 font-semibold text-[#8a7040]"
              >
                Intervals complete
              </button>
            ) : isSessionPaused ? (
              <button
                type="button"
                onClick={resumeRun}
                className="min-h-12 rounded-xl border border-[#3d3000] px-4 py-3 font-semibold text-[#D4AF37] active:bg-[#1a1400]"
              >
                Resume
              </button>
            ) : (
              <button
                type="button"
                onClick={pauseRun}
                className="min-h-12 rounded-xl border border-[#3d3000] px-4 py-3 font-semibold text-[#D4AF37] active:bg-[#1a1400]"
              >
                Pause
              </button>
            )}
            <button
              type="button"
              onClick={finishSession}
              className="min-h-12 rounded-xl bg-[#D4AF37] px-4 py-3 font-semibold text-black active:opacity-80"
            >
              Finish & save
            </button>
          </div>
          <button
            type="button"
            onClick={discardSession}
            className="mt-4 w-full py-2 text-sm text-[#8a7040] underline decoration-[#5a4a20] underline-offset-4"
          >
            Discard session
          </button>
        </section>

        {isRunOrJog ? (
          <section className="mt-5 rounded-2xl border border-[#2a2000] bg-[#0d0900] p-4">
            <p className="text-sm leading-relaxed text-[#b8a060]">
              Run/Jog records elapsed time only. GPS and distance tracking are
              not active.
            </p>
          </section>
        ) : activeWorkout && isIntervalWorkout ? (
          <section
            className={`mt-5 rounded-2xl border p-4 ${
              isRestInterval
                ? "border-[#263241] bg-[#0b1018]"
                : "border-[#2a2000] bg-[#0d0900]"
            }`}
          >
            <p
              className={`text-xs font-semibold uppercase tracking-widest ${
                isRestInterval ? "text-[#93c5fd]" : "text-[#D4AF37]"
              }`}
            >
              {isWorkoutComplete
                ? "Workout complete"
                : isRestInterval
                  ? "Recovery interval"
                  : `Movement ${currentInterval?.movementNumber} of ${currentInterval?.totalMovements}`}
            </p>
            {isWorkoutComplete ? (
              <p className="mt-2 text-lg font-semibold text-white">
                Great work. Your interval sequence is complete.
              </p>
            ) : (
              <>
                <p className="mt-2 text-xs text-[#8a7040]">
                  Round {currentInterval?.round} of {currentInterval?.rounds}
                </p>
                <h2 className="mt-1 text-xl font-semibold text-white">
                  {currentInterval?.type === "rest"
                    ? "Take a short recovery"
                    : (currentInterval?.exercise?.name ?? "Movement")}
                </h2>
                {currentInterval?.type === "rest" ? (
                  <p className="mt-2 text-sm leading-relaxed text-[#bfdbfe]">
                    Rest at an easy pace. Next up:{" "}
                    {currentInterval?.exercise?.name ?? "the next movement"}.
                  </p>
                ) : (
                  <>
                    <p className="mt-2 text-xs font-semibold text-[#D4AF37]">
                      {currentInterval?.exercise?.target}
                    </p>
                    <p className="mt-2 text-sm leading-relaxed text-[#b8a060]">
                      {currentInterval?.exercise?.cue}
                    </p>
                    <VideoPanel
                      title={currentInterval?.exercise?.name}
                      media={currentInterval?.exercise?.media}
                    />
                  </>
                )}
              </>
            )}
            <EquipmentList items={activeWorkout.equipment} />
            <p className="mt-3 text-xs leading-relaxed text-[#8a7040]">
              {activeWorkout.guidance}
            </p>
          </section>
        ) : activeWorkout ? (
          <section className="mt-5 rounded-2xl border border-[#2a2000] bg-[#0d0900] p-4">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#D4AF37]">
              Exercise sequence
            </p>
            <EquipmentList items={activeWorkout.equipment} />
            <p className="mt-3 text-xs leading-relaxed text-[#8a7040]">
              {activeWorkout.guidance}
            </p>
          </section>
        ) : (
          <section className="mt-5 rounded-2xl border border-[#2a2000] bg-[#0d0900] p-4">
            <VideoPanel
              title={activityName(activeRunType)}
              media={fitnessActivity?.media}
            />
            <p className="mt-3 text-sm leading-relaxed text-[#b8a060]">
              This saved session has no linked preset. Finish it, then choose a
              workout from the activity list to start a guided exercise
              sequence.
            </p>
          </section>
        )}
      </main>
    );
  }

  if (selectedActivity && !activeRun) {
    const workouts = asArray(FITNESS_WORKOUTS[selectedActivity.id]);

    return (
      <main className="mx-auto min-h-dvh max-w-lg px-5 pb-32 pt-[calc(1.5rem+env(safe-area-inset-top))]">
        <header>
          <button
            type="button"
            onClick={() => setSelectedActivityId(null)}
            aria-label="Back to Fitness categories"
            className="rounded-full border border-[#2a2000] px-3 py-2 text-sm font-semibold text-[#D4AF37]"
          >
            ‹ Fitness categories
          </button>
          <p className="mt-5 text-xs font-bold uppercase tracking-[0.2em] text-[#D4AF37]">
            {selectedActivity.eyebrow} · Exercise library
          </p>
          <h1 className="mt-2 text-3xl font-bold text-white">
            {selectedActivity.name}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#b8a060]">
            {selectedActivity.description}
          </p>
        </header>

        <aside className="mt-5 rounded-xl border border-amber-700/40 bg-amber-950/20 p-4">
          <p className="text-xs font-semibold uppercase tracking-widest text-amber-300">
            Read before starting
          </p>
          <p className="mt-2 text-sm leading-relaxed text-[#b8a060]">
            {selectedActivity.safetyNote}
          </p>
        </aside>

        <section
          className="mt-6 space-y-4"
          aria-label={`${selectedActivity.name} workouts`}
        >
          <h2 className="text-xs font-semibold uppercase tracking-widest text-[#8a7040]">
            Preset workouts
          </h2>
          {workouts.map((workout) => (
            <article
              key={workout.id}
              className="rounded-2xl border border-[#2a2000] bg-[#0d0900] p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-widest text-[#D4AF37]">
                    {workout.level}
                  </p>
                  <h3 className="mt-1 text-xl font-semibold text-white">
                    {workout.name}
                  </h3>
                </div>
                <span className="rounded-lg bg-[#1a1400] px-2 py-1 text-xs text-[#b8a060]">
                  {workout.exercises.length} exercises
                </span>
              </div>
              {workout.format?.label && (
                <p className="mt-3 rounded-lg border border-[#3d3000] bg-[#1a1400] p-3 text-sm font-semibold text-[#D4AF37]">
                  {workout.format.label}
                </p>
              )}
              <EquipmentList items={workout.equipment} />
              <p className="mt-3 text-sm leading-relaxed text-[#b8a060]">
                {workout.guidance}
              </p>
              <p className="mt-4 text-sm leading-relaxed text-[#b8a060]">
                This guided workout will show one movement at a time and
                automatically advance through each work and recovery interval.
              </p>
              <button
                type="button"
                onClick={() => beginWorkout(selectedActivity, workout)}
                disabled={!hydrated || Boolean(activeRun)}
                className="mt-5 min-h-12 w-full rounded-xl bg-[#D4AF37] px-4 py-3 font-semibold text-black transition active:opacity-80 disabled:opacity-40"
              >
                Prepare workout
              </button>
            </article>
          ))}
        </section>

        <section className="mt-6 rounded-2xl border border-[#2a2000] bg-[#0d0900] p-4">
          <h2 className="text-xs font-semibold uppercase tracking-widest text-[#8a7040]">
            Fitness resources
          </h2>
          <ul className="mt-2 space-y-2">
            {selectedActivity.sources?.map((source) => (
              <li key={source.url}>
                <a
                  href={source.url}
                  target="_blank"
                  rel="noreferrer noopener"
                  aria-label={`${source.title} (opens in a new tab)`}
                  className="text-sm text-[#D4AF37] underline underline-offset-4"
                >
                  {source.title} ↗
                </a>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs leading-relaxed text-[#8a7040]">
            These coach-editable starter lists are based on the linked health
            and fitness guidance. The demonstration videos are placeholders;
            review each plan for your needs and ability.
          </p>
        </section>
      </main>
    );
  }

  return (
    <main className="mx-auto min-h-dvh max-w-lg px-5 pb-32 pt-[calc(1.5rem+env(safe-area-inset-top))]">
      <header>
        <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#D4AF37]">
          Movement for every pace
        </p>
        <h1 className="mt-2 text-3xl font-bold text-white">Fitness</h1>
        <p className="mt-2 text-sm leading-relaxed text-[#b8a060]">
          Choose cardio, interval training, or functional strength and mobility.
        </p>
      </header>

      {activeRun && (
        <section className="mt-5 flex items-center justify-between gap-3 rounded-xl border border-[#D4AF37]/50 bg-[#1a1400] p-4">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#D4AF37]">
              Session in progress
            </p>
            <p className="mt-1 truncate text-sm font-semibold text-white">
              {workoutForSession(activeRun)?.name ??
                `${activityName(activeRun.activityType)} session`}
            </p>
            {staleSession && (
              <p
                data-stale-fitness-session-label
                className="mt-1 text-xs font-semibold text-amber-200"
              >
                Over 6 hours · Finish or discard
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => setSelectedActivityId(activeRun.activityType)}
            className="shrink-0 rounded-lg bg-[#D4AF37] px-3 py-2 text-xs font-semibold text-black"
          >
            Return to session
          </button>
        </section>
      )}

      <section className="mt-6 space-y-3" aria-label="Fitness categories">
        <h2 className="text-xs font-semibold uppercase tracking-widest text-[#8a7040]">
          Choose an activity
        </h2>
        <article className="relative isolate overflow-hidden rounded-2xl border border-[#2a2000] bg-[#0d0900] p-4">
          <PosterBackground
            media={featuredActivity?.media}
            variant="featured"
          />
          <div className="relative z-10">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#D4AF37]">
              {featuredActivity?.eyebrow}
            </p>
            <h2 className="mt-1 text-xl font-semibold text-white">
              {featuredActivity?.name}
            </h2>
            <p className="mt-1 text-sm text-white/80">
              {featuredActivity?.description}
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              {["run", "jog"].map((activityType) => (
                <button
                  key={activityType}
                  type="button"
                  onClick={() => beginRun(activityType)}
                  disabled={!hydrated || Boolean(activeRun)}
                  className="min-h-12 rounded-xl bg-[#D4AF37] px-4 py-3 font-semibold text-black transition active:opacity-80 disabled:opacity-50"
                >
                  Start {activityType === "run" ? "Run" : "Jog"}
                </button>
              ))}
            </div>
          </div>
        </article>

        {asArray(FITNESS_ACTIVITIES)
          .slice(1)
          .filter(Boolean)
          .map((activity, activityIndex) => (
            <button
              key={activity?.id ?? `activity-${activityIndex}`}
              type="button"
              onClick={() => setSelectedActivityId(activity?.id)}
              disabled={!hydrated || Boolean(activeRun)}
              aria-label={`Open ${activity?.name ?? "activity"} exercise library`}
              className="relative isolate w-full overflow-hidden rounded-2xl border border-[#2a2000] bg-[#0d0900] p-4 text-left transition-colors active:bg-[#1a1400] disabled:opacity-50"
            >
              <PosterBackground media={activity?.media} variant="featured" />
              <span className="relative z-10 flex items-end justify-between gap-3">
                <span>
                  <span className="block text-xs font-semibold uppercase tracking-widest text-[#D4AF37]">
                    {activity?.eyebrow}
                  </span>
                  <span className="mt-1 block text-xl font-semibold text-white">
                    {activity?.name}
                  </span>
                  <span className="mt-1 block text-sm text-white/90">
                    {activity?.description}
                  </span>
                </span>
                <span className="shrink-0 rounded-lg border border-white/25 bg-black/30 px-3 py-2 text-xs font-semibold text-white">
                  Open
                </span>
              </span>
            </button>
          ))}
      </section>

      {!hydrated ? (
        <section className="mt-6 rounded-2xl border border-[#2a2000] bg-[#0d0900] p-5 text-sm text-[#8a7040]">
          Loading your fitness log…
        </section>
      ) : (
        <section className="mt-6">
          <div className="flex items-end justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-[#8a7040]">
                History
              </p>
              <h2 className="mt-1 text-xl font-semibold text-white">
                Recent sessions
              </h2>
            </div>
            <span className="text-xs text-[#5a4a20]">
              {runs.length} {runs.length === 1 ? "session" : "sessions"}
            </span>
          </div>

          {runs.length === 0 ? (
            <p className="mt-3 rounded-2xl border border-[#2a2000] bg-[#0d0900] p-4 text-sm text-[#8a7040]">
              Completed fitness sessions will appear here.
            </p>
          ) : (
            <ol className="mt-3 space-y-2">
              {runs.map((run) => (
                <li
                  key={run.id}
                  data-run-history-entry={run.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-[#2a2000] bg-[#0d0900] p-4"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-white">
                      {workoutForSession(run)?.name ??
                        `${activityName(run.activityType)} session`}
                    </p>
                    <p className="mt-1 text-xs text-[#8a7040]">
                      {formatRunDate(run.startedAt)}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="font-semibold tabular-nums text-[#D4AF37]">
                      {formatDuration(run.durationSeconds)}
                    </span>
                    <button
                      type="button"
                      onClick={() => deleteRun(run)}
                      aria-label={`Delete ${workoutForSession(run)?.name ?? activityName(run.activityType)} session from ${formatRunDate(run.startedAt)}`}
                      className="min-h-11 rounded-lg border border-[#3d3000] px-3 py-2 text-xs font-semibold text-[#b8a060] transition active:bg-[#1a1400]"
                    >
                      Delete
                    </button>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>
      )}
      {undoReceipt && (
        <UndoToast
          message={undoReceipt.message}
          onUndo={undoRunChange}
          elevated
        />
      )}
    </main>
  );
}
