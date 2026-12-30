// Display-only helpers derived from visible logged records.
// Progression decisions (cleared, focus, rank) live exclusively in
// lib/progression.js; nothing here promotes or gates a phase.

import { BRANCHES, getPhase, getMovement, getBenchmark } from "../data/branches.js";
import { asArray } from "./dataWarnings.js";
import { isValidLocalDay, localDay } from "./records.js";

function timestampOf(record) {
  return record?.createdAt ?? record?.loggedAt ?? "";
}

function newestFirst(a, b) {
  return String(timestampOf(b)).localeCompare(String(timestampOf(a)));
}

// Stored localDay is authoritative and frozen. The fallback only covers a
// transient UI object that was never persisted.
export function recordLocalDay(record, fallback = new Date()) {
  if (isValidLocalDay(record?.localDay)) return record.localDay;
  return localDay(timestampOf(record) || fallback);
}

export { localDay };

export function setsToday(sets, ref = new Date()) {
  const today = localDay(ref);
  return asArray(sets).filter(
    (record) => record?.deletedAt == null && recordLocalDay(record, ref) === today,
  );
}

export function lastSetFor(sets, movementId) {
  return (
    asArray(sets)
      .filter((s) => s?.movementId === movementId && s?.deletedAt == null)
      .sort(newestFirst)[0] ?? null
  );
}

// Up to `limit` visible records, newest first. Screen components use this so
// ordering and slicing live with the derived display helpers.
export function recentFirst(records, limit = 5) {
  return [...asArray(records)]
    .filter((record) => record && record.deletedAt == null)
    .sort(newestFirst)
    .slice(0, limit);
}

// Newest visible sets for one branch and phase, for history lists.
export function recentSetsInPhase(sets, branchId, phaseNumber, limit = 5) {
  return recentFirst(
    asArray(sets).filter(
      (set) => set?.branchId === branchId && set?.phase === phaseNumber,
    ),
    limit,
  );
}

// Newest set logged against ANY movement in the phase, with its movement attached.
export function lastSetInPhase(sets, branchId, phaseNumber) {
  const newest = asArray(sets)
    .filter(
      (s) =>
        s?.deletedAt == null &&
        s?.branchId === branchId &&
        s?.phase === phaseNumber,
    )
    .sort(newestFirst)[0];
  if (!newest) return null;
  const movement =
    getMovement(newest.movementId)?.movement ??
    getBenchmark(branchId, phaseNumber);
  return { set: newest, movement };
}

export function branchHasActivity(sets, branchId) {
  return asArray(sets).some(
    (s) => s?.deletedAt == null && s?.branchId === branchId,
  );
}

// The most recently trained movement across all branches, or null.
export function lastTrained(sets) {
  const newest = [...asArray(sets)]
    .filter((record) => record?.deletedAt == null)
    .sort(newestFirst)[0];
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

function dayNumber(day) {
  if (!isValidLocalDay(day)) return null;
  const [year, month, date] = day.split("-").map(Number);
  return Date.UTC(year, month - 1, date) / 86_400_000;
}

function activityCollections(...collections) {
  return collections.flatMap((records) => asArray(records));
}

function activityDays(records, ref = new Date()) {
  const days = new Set();
  for (const record of asArray(records)) {
    if (record?.deletedAt != null) continue;
    const day = isValidLocalDay(record?.localDay)
      ? record.localDay
      : recordLocalDay(record, ref);
    if (day) days.add(day);
  }
  return days;
}

// Number of distinct frozen local days with any strength, skill, workout, or
// fitness activity. Legacy callers pass one array and keep the same behavior.
export function sessionDayCount(sets, skillSets = [], runs = [], workouts = []) {
  return activityDays(activityCollections(sets, skillSets, runs, workouts)).size;
}

// Consecutive training days ending today (or yesterday, so an evening rest
// day doesn't zero the streak before the day is over). Scheduled rest days are
// skipped; a missed scheduled training day breaks the streak.
export function dayStreak(
  sets,
  ref = new Date(),
  skillSets = [],
  runs = [],
  workouts = [],
  trainingSplit = null,
) {
  // New callers can pass one object: { sets, skillSets, runs, workouts }.
  // Legacy callers pass separate strength arrays and optional schedule data.
  let combined = { sets, skillSets, runs, workouts };
  if (
    sets &&
    typeof sets === "object" &&
    !Array.isArray(sets) &&
    (Object.hasOwn(sets, "sets") ||
      Object.hasOwn(sets, "skillSets") ||
      Object.hasOwn(sets, "runs") ||
      Object.hasOwn(sets, "workouts"))
  ) {
    combined = {
      sets: sets.sets,
      skillSets: sets.skillSets,
      runs: sets.runs,
      workouts: sets.workouts,
    };
  }

  const days = activityDays(
    activityCollections(
      combined.sets,
      combined.skillSets,
      combined.runs,
      combined.workouts,
    ),
    ref,
  );
  if (days.size === 0) return 0;

  const cursor = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate());
  const today = localDay(cursor);
  let streak = 0;

  // Today is still open. Count it only if activity exists; never break a streak
  // on an empty but unfinished scheduled training day.
  if (days.has(today)) streak += 1;
  cursor.setDate(cursor.getDate() - 1);

  while (true) {
    const day = localDay(cursor);

    if (days.has(day)) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
      continue;
    }

    if (trainingSplit) {
      const schedule =
        typeof trainingSplit === "function"
          ? trainingSplit(cursor)
          : null;
      const normalizedSchedule =
        schedule && typeof schedule === "object"
          ? schedule
          : null;

      // Rest days neither add nor break the streak.
      if (normalizedSchedule?.isRestDay) {
        cursor.setDate(cursor.getDate() - 1);
        continue;
      }

      // For a completed scheduled training day, a missing activity breaks the
      // streak. Today was handled above and is exempt from this check.
      if (day !== today) break;
      cursor.setDate(cursor.getDate() - 1);
    }

    // Legacy callers without a schedule preserve the ordinary consecutive
    // activity-day behavior and stop at the first gap.
    break;
  }

  return streak;
}

// Whole local days since the branch was last trained; null if never.
export function daysSinceBranchTrained(sets, branchId, ref = new Date()) {
  const newest = asArray(sets)
    .filter((s) => s?.deletedAt == null && s?.branchId === branchId)
    .sort(newestFirst)[0];
  if (!newest) return null;
  const trained = dayNumber(recordLocalDay(newest, ref));
  const today = dayNumber(localDay(ref));
  if (trained === null || today === null) return null;
  return Math.max(0, Math.round(today - trained));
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
