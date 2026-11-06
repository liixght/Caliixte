// Pure helpers that derive display state from logged sets.
// None of this is gating: it only decides what to highlight. Every phase stays tappable.

import { BRANCHES, getPhase, getMovement, getBenchmark } from "@/data/branches";
import { asArray } from "@/lib/dataWarnings";

function newestFirst(a, b) {
  return String(b?.loggedAt ?? "").localeCompare(String(a?.loggedAt ?? ""));
}

export function isSameLocalDay(iso, ref = new Date()) {
  const d = new Date(iso);
  return (
    d.getFullYear() === ref.getFullYear() &&
    d.getMonth() === ref.getMonth() &&
    d.getDate() === ref.getDate()
  );
}

export function setsToday(sets) {
  return asArray(sets).filter((s) => isSameLocalDay(s?.loggedAt));
}

export function lastSetFor(sets, movementId) {
  return (
    asArray(sets)
      .filter((s) => s?.movementId === movementId)
      .sort(newestFirst)[0] ?? null
  );
}

// Newest set logged against ANY movement in the phase, with its movement attached.
export function lastSetInPhase(sets, branchId, phaseNumber) {
  const newest = asArray(sets)
    .filter((s) => s?.branchId === branchId && s?.phase === phaseNumber)
    .sort(newestFirst)[0];
  if (!newest) return null;
  const movement =
    getMovement(newest.movementId)?.movement ??
    getBenchmark(branchId, phaseNumber);
  return { set: newest, movement };
}

// "Current" phase = the highest phase whose benchmark target the athlete has
// actually hit. Logging a set is not evidence on its own: a failed attempt or a
// variation must not promote them, which is what the old max-logged rule did.
// Purely a recommendation — every phase stays open, nothing is gated.
//
// Derived from the append-only `sets` log on purpose. Do not persist this as a
// field: it would become a second source of truth that desyncs during offline
// replay and cannot be re-derived after a rule change.
export function currentPhaseFor(sets, branchId) {
  const phases = asArray(BRANCHES[branchId]?.phases)
    .filter((entry) => entry && entry.phase != null)
    .sort((a, b) => b.phase - a.phase);
  const logs = asArray(sets);
  for (const { phase } of phases) {
    const benchmark = getBenchmark(branchId, phase);
    if (!benchmark || benchmark.target == null) continue;
    const met = logs.some(
      (set) =>
        set?.movementId === benchmark.id &&
        (benchmark.mode === "hold"
          ? set.holdSeconds != null && set.holdSeconds >= benchmark.target
          : set.reps != null && set.reps >= benchmark.target),
    );
    if (met) return phase;
  }
  return 1;
}

export function branchHasActivity(sets, branchId) {
  return asArray(sets).some((s) => s?.branchId === branchId);
}

// The most recently trained movement across all branches, or null.
export function lastTrained(sets) {
  const newest = [...asArray(sets)].sort(newestFirst)[0];
  if (!newest) return null;
  const phase = getPhase(newest.branchId, newest.phase);
  if (!phase) return null;
  const movement =
    getMovement(newest.movementId)?.movement ??
    getBenchmark(newest.branchId, newest.phase);
  return {
    branchId: newest.branchId,
    branch: BRANCHES[newest.branchId],
    phase,
    movement,
  };
}

// Local calendar-day key, e.g. "2026-3-14". Accepts a Date or ISO string.
function dayKey(value) {
  const d = value instanceof Date ? value : new Date(value);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

// Number of distinct local days with at least one logged set ("sessions").
export function sessionDayCount(sets) {
  return new Set(asArray(sets).map((s) => dayKey(s?.loggedAt))).size;
}

// Consecutive training days ending today (or yesterday, so an evening rest
// day doesn't zero the streak before the day is over).
export function dayStreak(sets, ref = new Date()) {
  const days = new Set(asArray(sets).map((s) => dayKey(s?.loggedAt)));
  if (days.size === 0) return 0;
  let cursor = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate());
  if (!days.has(dayKey(cursor))) cursor = new Date(cursor - 86_400_000);
  let streak = 0;
  while (days.has(dayKey(cursor))) {
    streak += 1;
    cursor = new Date(cursor - 86_400_000);
  }
  return streak;
}

// Whole local days since the branch was last trained; null if never.
export function daysSinceBranchTrained(sets, branchId, ref = new Date()) {
  const newest = asArray(sets)
    .filter((s) => s?.branchId === branchId)
    .sort(newestFirst)[0];
  if (!newest) return null;
  const startOf = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate());
  const d = new Date(newest.loggedAt);
  return Math.max(0, Math.round((startOf(ref) - startOf(d)) / 86_400_000));
}

// Recency tier for the body heatmap. "idle" covers both never-trained and 8+ days.
export function heatTier(daysSince) {
  if (daysSince === null) return "idle";
  if (daysSince === 0) return "hot";
  if (daysSince <= 3) return "warm";
  if (daysSince <= 7) return "cool";
  return "idle";
}

export function formatSetMetric(set, mode) {
  const parts = [];
  const reps = Number.isFinite(set?.reps) ? set.reps : null;
  const holdSeconds = Number.isFinite(set?.holdSeconds) ? set.holdSeconds : null;
  if (mode === "hold") {
    if (holdSeconds !== null) parts.push(`${holdSeconds}s`);
    if (reps !== null) parts.push(`${reps} reps`);
  } else {
    if (reps !== null) parts.push(`${reps} reps`);
    if (holdSeconds !== null) parts.push(`${holdSeconds}s`);
  }
  return parts.join(" · ") || "logged";
}

export function relativeDay(iso, ref = new Date()) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "recently";
  const startOf = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate());
  const days = Math.round((startOf(ref) - startOf(d)) / 86_400_000);
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 7) return `${days}d ago`;
  if (days < 30) return `${Math.floor(days / 7)}w ago`;
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}
