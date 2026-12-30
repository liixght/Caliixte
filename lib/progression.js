import { getBenchmark } from "../data/branches.js";
import { asArray } from "./dataWarnings.js";
import { isValidLocalDay } from "./records.js";

// Pure strength progression engine. Cleared work is derived only from
// qualifying sets; focus comes from append-only focus events and advances only
// after the current focus phase has been proven since that event.
//
// Callers normally pass visibleRecords(state) arrays. The engine also enforces
// tombstones and an optional reset boundary itself so a missed UI filter cannot
// award undeserved proof.

export const PROGRESSION_RULES = Object.freeze({ clearDaysRequired: 2 });

const DEFAULT_FOCUS_SOURCE = "default";
const FOCUS_SOURCES = new Set(["athlete", "coach", "placement"]);

function toMs(value) {
  if (value === null || value === undefined || value === "") return null;
  if (value instanceof Date) {
    const ms = value.getTime();
    return Number.isFinite(ms) ? ms : null;
  }
  const ms = typeof value === "number" ? value : Date.parse(value);
  return Number.isFinite(ms) ? ms : null;
}

function resetBoundary(options = {}) {
  let boundary = null;
  let boundaryMs = -Infinity;

  const consider = (value) => {
    const ms = toMs(value);
    if (ms !== null && ms > boundaryMs) {
      boundaryMs = ms;
      boundary = value;
    }
  };

  consider(options.resetAt);
  for (const event of asArray(options.resetEvents)) {
    if (!event || event.deletedAt != null) continue;
    consider(event.createdAt);
  }

  return { boundary, boundaryMs };
}

function cutoffMs(options = {}) {
  let cutoff = resetBoundary(options).boundaryMs;
  const sinceMs = toMs(options.since);
  if (sinceMs !== null && sinceMs > cutoff) cutoff = sinceMs;
  return cutoff;
}

function hasUsableTarget(benchmark) {
  return (
    benchmark &&
    typeof benchmark.id === "string" &&
    typeof benchmark.target === "number" &&
    Number.isFinite(benchmark.target) &&
    benchmark.target > 0
  );
}

// Distinct frozen local days on which the phase benchmark was met since the
// cutoff. A per-side benchmark needs both left and right on the same day.
export function proofDays(sets, branchId, phase, options = {}) {
  const benchmark = getBenchmark(branchId, phase);
  if (!hasUsableTarget(benchmark)) return [];

  const cutoff = cutoffMs(options);
  const days = new Map();

  for (const record of asArray(sets)) {
    if (!record || record.deletedAt != null) continue;
    if (record.movementId !== benchmark.id) continue;
    if (!isValidLocalDay(record.localDay)) continue;

    const createdAtMs = toMs(record.createdAt);
    if (createdAtMs === null || createdAtMs < cutoff) continue;

    const metric =
      benchmark.mode === "hold" ? record.holdSeconds : record.reps;
    if (
      typeof metric !== "number" ||
      !Number.isFinite(metric) ||
      metric < benchmark.target
    ) {
      continue;
    }

    if (benchmark.perSide) {
      if (record.side !== "left" && record.side !== "right") continue;
      const day = days.get(record.localDay) ?? { left: false, right: false };
      day[record.side] = true;
      days.set(record.localDay, day);
    } else {
      days.set(record.localDay, { left: true, right: true });
    }
  }

  return [...days.entries()]
    .filter(([, sides]) => sides.left && sides.right)
    .map(([localDay]) => localDay)
    .sort();
}

export function isPhaseCleared(sets, branchId, phase, options = {}) {
  return (
    proofDays(sets, branchId, phase, options).length >=
    PROGRESSION_RULES.clearDaysRequired
  );
}

// Highest phase with its OWN two proof days, or 0. Clearing a phase then
// counts everything below it as cleared; a single high-phase set never does.
export function highestCleared(sets, branchId, options = {}) {
  let highest = 0;
  for (let phase = 1; phase <= 6; phase += 1) {
    if (isPhaseCleared(sets, branchId, phase, options)) highest = phase;
  }
  return highest;
}

function latestFocusEvent(focusEvents, branchId, boundaryMs) {
  let latest = null;
  let latestMs = -Infinity;
  for (const event of asArray(focusEvents)) {
    if (!event || event.deletedAt != null) continue;
    if (event.branchId !== branchId) continue;
    if (!Number.isInteger(event.phase) || event.phase < 1 || event.phase > 6) {
      continue;
    }
    if (!FOCUS_SOURCES.has(event.source)) continue;
    const ms = toMs(event.createdAt);
    if (ms === null || ms < boundaryMs) continue;
    // Later appended events win a timestamp tie.
    if (ms >= latestMs) {
      latest = event;
      latestMs = ms;
    }
  }
  return latest;
}

// Start at the latest focus event (or phase 1 after the latest reset/beginning)
// and advance one phase at a time, only while the current focus phase has
// enough proof days created since that event. Old logs never advance a retrain.
export function effectiveFocus(sets, focusEvents, branchId, options = {}) {
  const { boundary, boundaryMs } = resetBoundary(options);
  const event = latestFocusEvent(focusEvents, branchId, boundaryMs);

  let phase = event ? event.phase : 1;
  const since = event ? event.createdAt : boundary;
  const source = event ? event.source : DEFAULT_FOCUS_SOURCE;

  while (
    phase < 6 &&
    proofDays(sets, branchId, phase, { since, resetAt: boundary }).length >=
      PROGRESSION_RULES.clearDaysRequired
  ) {
    phase += 1;
  }

  return { phase, since, source };
}

export function focusFlags(sets, focusEvents, branchId, options = {}) {
  const highest = highestCleared(sets, branchId, options);
  const focus = effectiveFocus(sets, focusEvents, branchId, options);
  return {
    retraining: focus.phase < highest,
    focusAboveCleared:
      focus.phase > highest + 1 && focus.source === "athlete",
  };
}

// Ladder display state. A retraining phase is the focus (with its tag), not a
// cleared check, even though lifetime achievement for it remains cleared.
export function phaseState(sets, focusEvents, branchId, phase, options = {}) {
  const highest = highestCleared(sets, branchId, options);
  const focus = effectiveFocus(sets, focusEvents, branchId, options);
  const retraining = focus.phase < highest;

  let state;
  if (phase === focus.phase) state = "focus";
  else if (phase <= highest) state = "cleared";
  else state = "ahead";

  return { state, retraining };
}
