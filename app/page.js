"use client";

// View 1 — Home / Strength screen.
// Answers "what do I do now?" first (Today card + Continue), then shows one
// strength branch's 6 phases as a simple vertical ladder. No pan/zoom. Every phase is
// tappable — highlighting is derived from logged sets, not gating.

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { APP_NAME } from "@/config";
import { BRANCHES, BRANCH_ORDER, PHASE_LABELS } from "@/data/branches";
import { asArray } from "@/lib/dataWarnings";
import { getGoalLabel } from "@/data/goals";
import { getScheduleForDate } from "@/data/trainingSplit";
import BottomSheet from "@/components/BottomSheet";
import BrandMark from "@/components/BrandMark";
import WorkoutRunner from "@/components/WorkoutRunner";
import PosterBackground from "@/components/PosterBackground";
import { useSessionExitGuard } from "@/components/SessionExitGuard";

import { useAthleteStore } from "@/store/useAthleteStore";
import { useVisibleSession } from "@/lib/useVisibleSession";
import { useSessionStore } from "@/store/useSessionStore";
import {
  setsToday,
  localDay,
  lastSetInPhase,
  branchHasActivity,
  formatSetMetric,
  relativeDay,
} from "@/lib/progress";
import { effectiveFocus, focusFlags, phaseState } from "@/lib/progression";
import { getRestDayMessage } from "@/data/restDayMessages";

export default function HomeScreen() {
  const [branchId, setBranchId] = useState("push");
  const [selected, setSelected] = useState(null); // selected phase overview
  const [activeWorkout, setActiveWorkout] = useState(null);
  const [showRestBranches, setShowRestBranches] = useState(false);
  const [homeNowMs, setHomeNowMs] = useState(null);
  const restDayMessage = getRestDayMessage();

  useEffect(() => {
    const refresh = () => setHomeNowMs(Date.now());
    refresh();
    document.addEventListener("visibilitychange", refresh);
    return () => document.removeEventListener("visibilitychange", refresh);
  }, []);

  const branch = BRANCHES[branchId];
  const phases = asArray(branch?.phases);

  const athleteName = useAthleteStore((s) => s.name);
  const goalLabel = getGoalLabel(useAthleteStore((s) => s.goal));
  const trainingSplit = useAthleteStore((s) => s.trainingSplit);

  const visible = useVisibleSession();
  const persistedActiveWorkout = useSessionStore((s) => s.activeWorkout);
  const discardActiveWorkout = useSessionStore((s) => s.discardActiveWorkout);
  const { requestConfirmation } = useSessionExitGuard();

  useEffect(() => {
    if (!persistedActiveWorkout?.startedAt) return undefined;
    const timer = window.setTimeout(() => setHomeNowMs(Date.now()), 0);
    return () => window.clearTimeout(timer);
  }, [persistedActiveWorkout?.startedAt]);
  const sets = visible.sets;
  const focusEvents = visible.focusEvents;
  const progressionOptions = useMemo(
    () => ({ resetAt: visible.resetAt }),
    [visible.resetAt],
  );
  const todaySchedule = useMemo(
    () => getScheduleForDate(trainingSplit),
    [trainingSplit],
  );
  const scheduledBranchIds = todaySchedule.branchIds;

  const today = useMemo(() => setsToday(sets), [sets]);
  const todayBranches = useMemo(
    () =>
      BRANCH_ORDER.filter((id) => today.some((s) => s.branchId === id)).map(
        (id) => BRANCHES[id]?.name ?? id,
      ),
    [today],
  );
  const activeWorkoutAgeMs =
    persistedActiveWorkout?.startedAt && homeNowMs !== null
      ? homeNowMs - Date.parse(persistedActiveWorkout.startedAt)
      : 0;
  const resumableWorkout =
    persistedActiveWorkout &&
    Number.isFinite(activeWorkoutAgeMs) &&
    activeWorkoutAgeMs >= 0 &&
    activeWorkoutAgeMs < 6 * 60 * 60 * 1000
      ? persistedActiveWorkout
      : null;

  const todayKey = localDay();
  const doneTodayBranchIds = useMemo(
    () =>
      new Set(
        visible.workouts
          .filter((workout) => workout.localDay === todayKey)
          .map((workout) => workout.branchId),
      ),
    [visible.workouts, todayKey],
  );

  // Effective focus and flags are derived fresh from visible records for every
  // branch. A single set at a higher phase never promotes or clears anything.
  const branchFocus = Object.fromEntries(
    BRANCH_ORDER.map((id) => {
      const focus = effectiveFocus(sets, focusEvents, id, progressionOptions);
      const flags = focusFlags(sets, focusEvents, id, progressionOptions);
      return [id, { focus, ...flags }];
    }),
  );

  function openPhase(targetBranchId, phase) {
    setBranchId(targetBranchId);
    setSelected(phase);
  }

  function startPhaseWorkout({ branchId: targetBranchId, phaseNumber }) {
    setBranchId(targetBranchId);
    setSelected(null);
    setActiveWorkout({ branchId: targetBranchId, phaseNumber });
  }

  function renderBranchStart(id) {
    const name = BRANCHES[id]?.name ?? id;
    const info = branchFocus[id];
    const phaseNumber = info.focus.phase;
    const doneToday = doneTodayBranchIds.has(id);

    if (doneToday) {
      return (
        <div
          key={id}
          data-today-done={id}
          className="rounded-xl border border-[#3d3000] bg-[#1a1400]/60 px-3 py-3"
        >
          <span className="block text-xs font-bold uppercase tracking-widest text-[#D4AF37]">
            ✓ Done today · {name}
          </span>
          <span className="mt-0.5 block truncate text-sm font-semibold text-white">
            Phase {phaseNumber}
            {info.retraining ? " · Retraining" : ""}
          </span>
          <button
            type="button"
            data-train-again={id}
            onClick={() => {
              setBranchId(id);
              setActiveWorkout({ branchId: id, phaseNumber });
            }}
            className="mt-2 min-h-11 rounded-lg border border-[#3d3000] px-3 py-2 text-xs font-semibold text-[#D4AF37] transition active:bg-[#1a1400]"
          >
            Train again
          </button>
        </div>
      );
    }

    return (
      <button
        key={id}
        type="button"
        data-today-start={id}
        data-focus-phase={phaseNumber}
        aria-label={`Start ${name} · Phase ${phaseNumber}${info.retraining ? " · Retraining" : ""}`}
        onClick={() => {
          setBranchId(id);
          setActiveWorkout({ branchId: id, phaseNumber });
        }}
        className="rounded-xl bg-[#D4AF37] px-3 py-3 text-left text-black shadow-[0_0_24px_rgba(212,175,55,0.3)] transition active:scale-[0.99]"
      >
        <span className="block text-xs font-bold uppercase tracking-widest opacity-70">
          Start {name}
        </span>
        <span className="mt-0.5 block truncate font-semibold">
          Phase {phaseNumber}
          {info.retraining ? " · Retraining" : ""}
        </span>
      </button>
    );
  }

  const todayLabel = new Date().toLocaleDateString(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
  });

  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 bg-[#070809] bg-no-repeat"
        style={{
          backgroundImage:
            "linear-gradient(180deg, rgb(7 8 9 / 18%) 0%, rgb(7 8 9 / 30%) 52%, rgb(7 8 9 / 68%) 100%), url('/images/greek-statue-back.png')",
          backgroundSize: "cover",
          backgroundPosition: "center 38%",
        }}
      />
      <main className="relative mx-auto max-w-lg px-5 pb-32 pt-[calc(1.5rem+env(safe-area-inset-top))]">
        {/* Compact header */}
        <header className="flex items-start justify-between gap-4 select-none">
          <div className="flex items-center gap-2">
            <BrandMark size={36} />
            <p className="font-display text-sm font-semibold uppercase tracking-[0.18em] text-[#D4AF37] select-none">
              {APP_NAME}
            </p>
          </div>
          {athleteName && (
            <div className="min-w-0 text-right">
              <p className="truncate font-semibold text-white">
                {athleteName.split(" ")[0]}
              </p>
              {goalLabel && (
                <p className="truncate text-xs text-[#D4AF37]">
                  <span aria-hidden="true">✦</span> {goalLabel}
                </p>
              )}
            </div>
          )}
        </header>

        {/* Today card */}
        <section className="mt-6 rounded-2xl border border-[#2a2000] bg-[#0d0900] p-4">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#8a7040]">
            Today · {todayLabel}
          </p>
          <p className="mt-1 text-lg font-semibold text-white">
            {today.length === 0
              ? scheduledBranchIds.length
                ? "No sets logged yet."
                : restDayMessage
              : `${today.length} ${today.length === 1 ? "set" : "sets"} · ${todayBranches.join(", ")}`}
          </p>
          <div className="mt-3 flex items-center justify-between gap-3 border-t border-[#2a2000] pt-3">
            <span className="text-xs font-semibold uppercase tracking-widest text-[#8a7040]">
              On your split
            </span>
            <span className="text-right text-sm font-medium text-[#D4AF37]">
              {scheduledBranchIds.length
                ? scheduledBranchIds
                    .map((id) => BRANCHES[id]?.name ?? id)
                    .join(" + ")
                : "Rest day"}
            </span>
          </div>
          {scheduledBranchIds.length === 0 && today.length > 0 && (
            <p className="mt-3 text-sm leading-relaxed text-[#b8a060]">
              {restDayMessage}
            </p>
          )}
          {scheduledBranchIds.length > 0 ? (
            <div
              className={`mt-4 grid gap-2 ${
                scheduledBranchIds.length === 1 ? "grid-cols-1" : "grid-cols-2"
              }`}
            >
              {scheduledBranchIds.map((id) => renderBranchStart(id))}
            </div>
          ) : (
            <div className="mt-4">
              {!showRestBranches ? (
                <button
                  type="button"
                  onClick={() => setShowRestBranches(true)}
                  className="rounded-lg border border-[#2a2000] px-3 py-2 text-xs font-semibold text-[#b8a060] transition active:bg-[#1a1400]"
                >
                  Train anyway
                </button>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  {BRANCH_ORDER.map((id) => renderBranchStart(id))}
                </div>
              )}
            </div>
          )}
          <div className="mt-3 border-t border-[#2a2000] pt-2">
            <Link
              href="/progression"
              className="inline-flex min-h-11 items-center text-xs font-semibold text-[#D4AF37] underline decoration-[#D4AF37]/40 underline-offset-4"
            >
              How progression works →
            </Link>
          </div>
        </section>

        {resumableWorkout && (
          <section
            data-resume-workout
            className="mt-4 rounded-2xl border border-[#D4AF37]/50 bg-[#1a1400] p-4"
          >
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#D4AF37]">
                Resume workout
              </p>
              <p className="mt-1 truncate text-sm font-semibold text-white">
                {BRANCHES[resumableWorkout.branchId]?.name ?? resumableWorkout.branchId}
                {" · "}Phase {resumableWorkout.phase}
                {resumableWorkout.restEndsAt
                  ? " · Rest timer"
                  : ` · Set ${resumableWorkout.setNumber}`}
              </p>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                type="button"
                data-resume-workout-button
                onClick={() => {
                  setActiveWorkout({
                    branchId: resumableWorkout.branchId,
                    phaseNumber: resumableWorkout.phase,
                  });
                }}
                className="min-h-11 rounded-lg bg-[#D4AF37] px-3 py-2 text-xs font-semibold text-black"
              >
                Resume
              </button>
              <button
                type="button"
                data-end-resumable-workout-button
                onClick={() =>
                  requestConfirmation({
                    eyebrow: "End workout",
                    title: "End this unfinished workout?",
                    message:
                      "The resume card will be removed. Any sets already logged will remain in your history.",
                    confirmLabel: "End session",
                    cancelLabel: "Keep workout",
                    danger: true,
                    onConfirm: discardActiveWorkout,
                  })
                }
                className="min-h-11 rounded-lg border border-rose-500/60 px-3 py-2 text-xs font-semibold text-rose-200 active:bg-rose-950/50"
              >
                End session
              </button>
            </div>
          </section>
        )}

        {/* Branch switcher */}
        <nav
          aria-label="Strength branches"
          className="mt-6 grid grid-cols-4 gap-1 rounded-2xl border border-[#2a2000] bg-[#0d0900] p-1"
        >
          {BRANCH_ORDER.map((id) => {
            const active = id === branchId;
            const hasActivity = branchHasActivity(sets, id);
            return (
              <button
                key={id}
                onClick={() => {
                  setBranchId(id);
                  setSelected(null);
                }}
                aria-pressed={active}
                className={`flex flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-2 text-center transition-colors ${
                  active
                    ? "bg-[#D4AF37] text-black shadow-[0_0_16px_rgba(212,175,55,0.35)]"
                    : "text-[#8a7040] active:bg-[#1a1400]"
                }`}
              >
                <span className="block text-sm font-semibold">
                  {BRANCHES[id]?.name ?? id}
                </span>
                <span
                  className={`block text-[10px] font-semibold ${
                    active ? "text-black/60" : "text-[#5a4a20]"
                  }`}
                >
                  {hasActivity ? `P${branchFocus[id].focus.phase}` : "—"}
                </span>
              </button>
            );
          })}
        </nav>

        {/* Phase ladder */}
        <ol className="mt-6">
          {phases.map((p, i) => {
            const isLast = i === phases.length - 1;
            const isSummit = p.phase === 6;
            const state = phaseState(
              sets,
              focusEvents,
              branchId,
              p.phase,
              progressionOptions,
            ).state;
            const isRetraining =
              state === "focus" && branchFocus[branchId]?.retraining;
            const movements = asArray(p?.movements);
            const benchmark = movements.find((mv) => mv?.benchmark) ?? null;
            const variations = movements.length - 1;
            const last = lastSetInPhase(sets, branchId, p.phase);

            const circle = {
              cleared: "border-[#D4AF37]/40 bg-[#0d0900] text-[#8a7040]",
              focus:
                "border-[#D4AF37] bg-[#0d0900] text-[#D4AF37] shadow-[0_0_22px_rgba(212,175,55,0.5)]",
              ahead: "border-[#3d3000] bg-[#0d0900] text-[#b8a060]",
            }[state];

            const card = {
              cleared: "border-[#2a2000] bg-[#0d0900]/50",
              focus:
                "border-[#D4AF37]/60 bg-[#0d0900] shadow-[0_0_24px_rgba(212,175,55,0.18)]",
              ahead: "border-[#2a2000] bg-[#0d0900]/70",
            }[state];

            return (
              <li key={p.phase} className="flex items-stretch gap-4">
                {/* Number + connector */}
                <div className="flex w-10 shrink-0 flex-col items-center">
                  <span
                    data-ladder-state={state}
                    className={`flex h-10 w-10 items-center justify-center rounded-full border-2 font-bold ${
                      isSummit && state !== "focus"
                        ? "border-[#D4AF37]/50 text-[#D4AF37]"
                        : circle
                    }`}
                  >
                    {isSummit
                      ? "★"
                      : state === "cleared"
                        ? "✓"
                        : p.phase}
                  </span>
                  {!isLast && (
                    <span
                      className={`my-1 w-px flex-1 ${
                        state === "cleared" ? "bg-[#D4AF37]/30" : "bg-[#2a2000]"
                      }`}
                    />
                  )}
                </div>

                {/* Card */}
                <button
                  onClick={() => setSelected(p)}
                  className={`relative isolate mb-3 flex min-w-0 flex-1 items-center justify-between gap-3 overflow-hidden rounded-2xl border p-4 text-left transition-colors active:bg-[#1a1400] ${card} ${
                    isSummit ? "border-[#D4AF37]/40 py-5" : ""
                  } ${state === "cleared" ? "opacity-80" : ""}`}
                >
                  <PosterBackground media={benchmark?.media} />
                  <span className="relative z-10 min-w-0">
                    <span
                      className={`block text-xs font-semibold uppercase tracking-widest ${
                        state === "focus" || isSummit
                          ? "text-[#D4AF37]"
                          : "text-[#8a7040]"
                      }`}
                    >
                      {isSummit
                        ? "Phase 6 — Skill"
                        : `Phase ${p.phase} — ${PHASE_LABELS[p.phase] ?? "Training"}`}
                      {state === "focus" && (
                        <span className="ml-2 text-white/70">
                          · You are here
                        </span>
                      )}
                      {isRetraining && (
                        <span
                          data-retraining-tag
                          className="ml-2 rounded-full border border-[#D4AF37]/50 px-2 py-0.5 text-[10px] font-bold text-[#D4AF37]"
                        >
                          Retraining
                        </span>
                      )}
                    </span>
                    <span
                      className={`mt-0.5 block font-medium text-white ${
                        isSummit ? "text-lg" : ""
                      }`}
                    >
                      {benchmark?.name ?? "Benchmark not set"}
                      {variations > 0 && (
                        <span className="ml-2 text-xs font-normal text-[#5a4a20]">
                          +{variations}{" "}
                          {variations === 1 ? "variation" : "variations"}
                        </span>
                      )}
                    </span>
                    <span className="mt-1 block truncate text-xs text-[#8a7040]">
                      {last
                        ? `Last: ${last.movement?.name ?? "Unknown movement"} · ${formatSetMetric(last.set, last.movement?.mode)}${last.set.side ? ` · ${last.set.side}` : ""} · ${relativeDay(last.set.createdAt ?? last.set.loggedAt)}`
                        : "Not started"}
                    </span>
                  </span>
                  <span className="shrink-0 text-[#3d3000]" aria-hidden="true">
                    ›
                  </span>
                </button>
              </li>
            );
          })}
        </ol>

        {selected && (
          <BottomSheet
            key={`${branchId}-${selected.phase}`}
            branch={branch}
            phase={selected}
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
    </>
  );
}
