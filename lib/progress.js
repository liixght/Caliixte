// Pure helpers that derive display state from logged sets.
// None of this is gating: it only decides what to highlight. Every phase stays tappable.

import { BRANCHES, getPhase, getMovement, getBenchmark } from "@/data/branches";

function newestFirst(a, b) {
  return b.loggedAt.localeCompare(a.loggedAt);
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
  return sets.filter((s) => isSameLocalDay(s.loggedAt));
}

export function lastSetFor(sets, movementId) {
  return (
    sets.filter((s) => s.movementId === movementId).sort(newestFirst)[0] ?? null
  );
}

// Newest set logged against ANY movement in the phase, with its movement attached.
export function lastSetInPhase(sets, branchId, phaseNumber) {
  const newest = sets
    .filter((s) => s.branchId === branchId && s.phase === phaseNumber)
    .sort(newestFirst)[0];
  if (!newest) return null;
  const movement =
    getMovement(newest.movementId)?.movement ??
    getBenchmark(branchId, phaseNumber);
  return { set: newest, movement };
}

// "Current" phase heuristic: highest phase in the branch with at least one
// logged set; Phase 1 if nothing logged. Purely visual until real gating exists.
export function currentPhaseFor(sets, branchId) {
  const logged = sets.filter((s) => s.branchId === branchId);
  if (logged.length === 0) return 1;
  return Math.max(...logged.map((s) => s.phase));
}

export function branchHasActivity(sets, branchId) {
  return sets.some((s) => s.branchId === branchId);
}

// The most recently trained movement across all branches, or null.
export function lastTrained(sets) {
  const newest = [...sets].sort(newestFirst)[0];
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

export function formatSetMetric(set, mode) {
  const parts = [];
  if (mode === "hold") {
    if (set.holdSeconds !== null) parts.push(`${set.holdSeconds}s`);
    if (set.reps !== null) parts.push(`${set.reps} reps`);
  } else {
    if (set.reps !== null) parts.push(`${set.reps} reps`);
    if (set.holdSeconds !== null) parts.push(`${set.holdSeconds}s`);
  }
  return parts.join(" · ");
}

export function relativeDay(iso, ref = new Date()) {
  const d = new Date(iso);
  const startOf = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate());
  const days = Math.round((startOf(ref) - startOf(d)) / 86_400_000);
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 7) return `${days}d ago`;
  if (days < 30) return `${Math.floor(days / 7)}w ago`;
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}
