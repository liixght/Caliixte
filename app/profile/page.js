"use client";

// Profile / My Progress screen. Local-only, derived entirely from the athlete
// profile and logged sets — no social features (no followers/following; the
// stat pills show training volume instead). The body heatmap maps branches to
// muscle regions; a per-branch snapshot sits where the future radar chart will.

import { useMemo } from "react";
import {
  BRANCHES,
  BRANCH_ORDER,
  PHASE_LABELS,
  getBenchmark,
} from "@/data/branches";
import { getGoalLabel } from "@/data/goals";
import BodyHeatmap from "@/components/BodyHeatmap";
import { useSessionStore, useHydrated } from "@/store/useSessionStore";
import { useAthleteStore } from "@/store/useAthleteStore";
import {
  sessionDayCount,
  dayStreak,
  daysSinceBranchTrained,
  heatTier,
  currentPhaseFor,
  branchHasActivity,
} from "@/lib/progress";

function initialsOf(name) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  return parts
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join("");
}

export default function ProfileScreen() {
  const athleteName = useAthleteStore((s) => s.name);
  const athleteSex = useAthleteStore((s) => s.sex);
  const goalLabel = getGoalLabel(useAthleteStore((s) => s.goal));
  const onboardedAt = useAthleteStore((s) => s.onboardedAt);
  const resetAthlete = useAthleteStore((s) => s.reset);

  const hydrated = useHydrated();
  const allSets = useSessionStore((s) => s.sets);
  const sets = useMemo(() => (hydrated ? allSets : []), [hydrated, allSets]);

  const sessions = useMemo(() => sessionDayCount(sets), [sets]);
  const streak = useMemo(() => dayStreak(sets), [sets]);

  const heat = useMemo(() => {
    const tiers = {};
    const since = {};
    for (const id of BRANCH_ORDER) {
      since[id] = daysSinceBranchTrained(sets, id);
      tiers[id] = heatTier(since[id]);
    }
    return { tiers, since };
  }, [sets]);

  const memberSince = onboardedAt
    ? new Date(onboardedAt).toLocaleDateString(undefined, {
        month: "long",
        year: "numeric",
      })
    : null;

  const stats = [
    {
      label: sets.length === 1 ? "Set logged" : "Sets logged",
      value: sets.length,
    },
    { label: sessions === 1 ? "Session" : "Sessions", value: sessions },
    { label: "Day streak", value: streak },
  ];

  return (
    <main className="mx-auto max-w-lg px-5 pb-32 pt-6">
      <header>
        <h1 className="text-center text-lg font-semibold text-white">
          My Progress
        </h1>
      </header>

      {/* Identity card */}
      <section className="mt-6 flex items-center gap-4 rounded-2xl border border-[#2a2000] bg-[#0d0900] p-4">
        <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-[#D4AF37]/40 bg-[#1a1400] text-xl font-bold text-[#D4AF37] shadow-[0_0_20px_rgba(212,175,55,0.15)]">
          {initialsOf(athleteName)}
        </span>
        <div className="min-w-0">
          <p className="truncate text-lg font-semibold text-white">
            {athleteName || "Athlete"}
          </p>
          {goalLabel && (
            <p className="truncate text-sm text-[#D4AF37]">
              <span aria-hidden="true">✦</span> {goalLabel}
            </p>
          )}
          {memberSince && (
            <p className="mt-0.5 text-xs text-[#8a7040]">
              Training since {memberSince}
            </p>
          )}
        </div>
      </section>

      {/* Stat pills */}
      <section className="mt-4 grid grid-cols-3 gap-2">
        {stats.map((s) => (
          <div
            key={s.label}
            className="rounded-xl border border-[#2a2000] bg-[#0d0900] px-3 py-2.5 text-center"
          >
            <p className="text-lg font-bold text-white">{s.value}</p>
            <p className="text-[10px] font-semibold uppercase tracking-widest text-[#8a7040]">
              {s.label}
            </p>
          </div>
        ))}
      </section>

      {/* Personal heatmap */}
      <section className="mt-6 rounded-2xl border border-[#2a2000] bg-[#0d0900] p-4">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#8a7040]">
          Personal Heatmap
        </p>
        <div className="mt-4">
          <BodyHeatmap tiers={heat.tiers} sex={athleteSex} />
        </div>
      </section>

      {/* Branch snapshot */}
      <section className="mt-6 rounded-2xl border border-[#2a2000] bg-[#0d0900] p-4">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#8a7040]">
          Branches
        </p>
        <ul className="mt-2 divide-y divide-[#2a2000]">
          {BRANCH_ORDER.map((id) => {
            const active = branchHasActivity(sets, id);
            const phase = currentPhaseFor(sets, id);
            const benchmark = getBenchmark(id, phase);
            const days = heat.since[id];
            return (
              <li
                key={id}
                className="flex items-center justify-between gap-3 py-3"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-white">
                    {BRANCHES[id].name}
                  </p>
                  <p className="truncate text-xs text-[#8a7040]">
                    {active
                      ? `Phase ${phase} — ${PHASE_LABELS[phase]} · ${benchmark.name}`
                      : "Not started"}
                  </p>
                </div>
                <span
                  className={`shrink-0 text-xs font-semibold ${
                    days === 0 ? "text-[#D4AF37]" : "text-[#8a7040]"
                  }`}
                >
                  {days === null
                    ? "—"
                    : days === 0
                      ? "Today"
                      : days === 1
                        ? "Yesterday"
                        : days < 7
                          ? `${days}d ago`
                          : `${Math.floor(days / 7)}w ago`}
                </span>
              </li>
            );
          })}
        </ul>
      </section>

      {process.env.NODE_ENV === "development" && (
        <button
          onClick={resetAthlete}
          className="mt-6 w-full text-center text-xs text-[#3d3000] active:text-[#8a7040]"
        >
          Reset profile (dev only)
        </button>
      )}
    </main>
  );
}
