"use client";

// View 1 — Home / Strength screen.
// Answers "what do I do now?" first (Today card + Continue), then shows one
// strength branch's 6 phases as a simple vertical ladder. No pan/zoom. Every phase is
// tappable — highlighting is derived from logged sets, not gating.

import { useMemo, useState } from "react";
import { APP_NAME } from "@/config";
import { BRANCHES, BRANCH_ORDER, PHASE_LABELS } from "@/data/branches";
import { asArray } from "@/lib/dataWarnings";
import { getGoalLabel } from "@/data/goals";
import { getScheduleForDate } from "@/data/trainingSplit";
import BottomSheet from "@/components/BottomSheet";
import BrandMark from "@/components/BrandMark";
import WorkoutRunner from "@/components/WorkoutRunner";
import PosterBackground from "@/components/PosterBackground";

import { useSessionStore, useHydrated } from "@/store/useSessionStore";
import { useAthleteStore } from "@/store/useAthleteStore";
import {
  setsToday,
  lastSetInPhase,
  currentPhaseFor,
  branchHasActivity,
  lastTrained,
  formatSetMetric,
  relativeDay,
} from "@/lib/progress";

const REST_DAY_MESSAGES = [
  "Today is your day off—you earned it. Recovery is part of the work.",
  "Rest well. Your body is building strength between sessions.",
  "A lighter day still moves you forward. Enjoy your recovery.",
  "Take the day to recharge. You’ll be ready for the next session.",
];

export default function HomeScreen() {
  const [branchId, setBranchId] = useState("push");
  const [selected, setSelected] = useState(null); // selected phase overview
  const [activeWorkout, setActiveWorkout] = useState(null);
  const restDayMessage =
    REST_DAY_MESSAGES[new Date().getUTCDay() % REST_DAY_MESSAGES.length];
  const branch = BRANCHES[branchId];
  const phases = asArray(branch?.phases);

  const athleteName = useAthleteStore((s) => s.name);
  const goalLabel = getGoalLabel(useAthleteStore((s) => s.goal));
  const trainingSplit = useAthleteStore((s) => s.trainingSplit);

  const hydrated = useHydrated();
  const todaySchedule = useMemo(
    () => getScheduleForDate(trainingSplit),
    [trainingSplit],
  );
  const scheduledBranchIds = todaySchedule.branchIds;
  const allSets = useSessionStore((s) => s.sets);
  const sets = useMemo(() => (hydrated ? allSets : []), [hydrated, allSets]);

  const today = useMemo(() => setsToday(sets), [sets]);
  const todayBranches = useMemo(
    () =>
      BRANCH_ORDER.filter((id) => today.some((s) => s.branchId === id)).map(
        (id) => BRANCHES[id]?.name ?? id,
      ),
    [today],
  );
  const continueTarget = useMemo(() => lastTrained(sets), [sets]);
  const currentPhase = currentPhaseFor(sets, branchId);

  function openPhase(targetBranchId, phase) {
    setBranchId(targetBranchId);
    setSelected(phase);
  }

  function onContinue() {
    if (!continueTarget) return;
    openPhase(continueTarget.branchId, continueTarget.phase);
  }

  function startPhaseWorkout({ branchId: targetBranchId, phaseNumber }) {
    setBranchId(targetBranchId);
    setSelected(null);
    setActiveWorkout({ branchId: targetBranchId, phaseNumber });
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
      <main className="relative mx-auto max-w-lg px-5 pb-32 pt-6">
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
              {scheduledBranchIds.map((id) => {
                const phaseNumber = currentPhaseFor(sets, id);
                return (
                  <button
                    key={id}
                    onClick={() => {
                      setBranchId(id);
                      setActiveWorkout({ branchId: id, phaseNumber });
                    }}
                    className="rounded-xl bg-[#D4AF37] px-3 py-3 text-left text-black shadow-[0_0_24px_rgba(212,175,55,0.3)] transition active:scale-[0.99]"
                  >
                    <span className="block text-xs font-bold uppercase tracking-widest opacity-70">
                      Start {BRANCHES[id]?.name ?? id}
                    </span>
                    <span className="mt-0.5 block truncate font-semibold">
                      Phase {phaseNumber}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            continueTarget && (
              <button
                onClick={onContinue}
                className="mt-4 flex w-full items-center gap-3 rounded-xl bg-[#D4AF37] px-4 py-3 text-left text-black shadow-[0_0_24px_rgba(212,175,55,0.3)] transition active:scale-[0.99]"
              >
                <span className="text-lg leading-none" aria-hidden="true">
                  ▶
                </span>
                <span className="min-w-0">
                  <span className="block text-xs font-bold uppercase tracking-widest opacity-70">
                    Repeat last phase workout
                  </span>
                  <span className="block truncate font-semibold">
                    {continueTarget.branch?.name ?? continueTarget.branchId} ·
                    Phase {continueTarget.phase.phase}
                  </span>
                </span>
              </button>
            )
          )}
        </section>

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
                  {hasActivity ? `P${currentPhaseFor(sets, id)}` : "—"}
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
            const state =
              p.phase < currentPhase
                ? "behind"
                : p.phase === currentPhase
                  ? "current"
                  : "ahead";
            const movements = asArray(p?.movements);
            const benchmark = movements.find((mv) => mv?.benchmark) ?? null;
            const variations = movements.length - 1;
            const last = lastSetInPhase(sets, branchId, p.phase);

            const circle = {
              behind: "border-[#D4AF37]/40 bg-[#0d0900] text-[#8a7040]",
              current:
                "border-[#D4AF37] bg-[#0d0900] text-[#D4AF37] shadow-[0_0_22px_rgba(212,175,55,0.5)]",
              ahead: "border-[#3d3000] bg-[#0d0900] text-[#b8a060]",
            }[state];

            const card = {
              behind: "border-[#2a2000] bg-[#0d0900]/50",
              current:
                "border-[#D4AF37]/60 bg-[#0d0900] shadow-[0_0_24px_rgba(212,175,55,0.18)]",
              ahead: "border-[#2a2000] bg-[#0d0900]/70",
            }[state];

            return (
              <li key={p.phase} className="flex items-stretch gap-4">
                {/* Number + connector */}
                <div className="flex w-10 shrink-0 flex-col items-center">
                  <span
                    className={`flex h-10 w-10 items-center justify-center rounded-full border-2 font-bold ${
                      isSummit && state !== "current"
                        ? "border-[#D4AF37]/50 text-[#D4AF37]"
                        : circle
                    }`}
                  >
                    {isSummit ? "★" : state === "behind" ? "✓" : p.phase}
                  </span>
                  {!isLast && (
                    <span
                      className={`my-1 w-px flex-1 ${
                        state === "behind" ? "bg-[#D4AF37]/30" : "bg-[#2a2000]"
                      }`}
                    />
                  )}
                </div>

                {/* Card */}
                <button
                  onClick={() => setSelected(p)}
                  className={`relative isolate mb-3 flex min-w-0 flex-1 items-center justify-between gap-3 overflow-hidden rounded-2xl border p-4 text-left transition-colors active:bg-[#1a1400] ${card} ${
                    isSummit ? "border-[#D4AF37]/40 py-5" : ""
                  } ${state === "behind" ? "opacity-75" : ""}`}
                >
                  <PosterBackground media={benchmark?.media} />
                  <span className="relative z-10 min-w-0">
                    <span
                      className={`block text-xs font-semibold uppercase tracking-widest ${
                        state === "current" || isSummit
                          ? "text-[#D4AF37]"
                          : "text-[#8a7040]"
                      }`}
                    >
                      {isSummit
                        ? "Phase 6 — The Skill"
                        : `Phase ${p.phase} — ${PHASE_LABELS[p.phase] ?? "Training"}`}
                      {state === "current" && !isSummit && (
                        <span className="ml-2 text-white/70">
                          · You are here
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
                        ? `Last: ${last.movement?.name ?? "Unknown movement"} · ${formatSetMetric(last.set, last.movement?.mode)} · ${relativeDay(last.set.loggedAt)}`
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
