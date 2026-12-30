import { asArray } from "./dataWarnings.js";
import { createId } from "./id.js";

// Append-only record factories for the local training log. Records are never
// removed from their arrays: corrections are new records, and deletions are
// tombstones (`deletedAt`).

const LOCAL_DAY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const SIDES = new Set(["left", "right"]);
const FOCUS_SOURCES = new Set(["athlete", "coach", "placement"]);
const BRANCH_IDS = new Set(["push", "pull", "legs", "core"]);

function pad(value) {
  return String(value).padStart(2, "0");
}

function isObject(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

export function normalizeIso(value) {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value !== "string" && typeof value !== "number" && !(value instanceof Date)) {
    return null;
  }
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function cleanString(value) {
  return typeof value === "string" ? value.trim() : "";
}

function nullableString(value) {
  return typeof value === "string" && value.length > 0 ? value : null;
}

// The athlete's local calendar day, stored once when a record is created.
// "2026-03-08", never recomputed from a stored timestamp later.
export function localDay(value = new Date()) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function isValidLocalDay(value) {
  if (typeof value !== "string") return false;
  const match = LOCAL_DAY_PATTERN.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function commonFields(prefix, input, aliases = []) {
  const source = isObject(input) ? input : {};
  const createdAt =
    normalizeIso(source.createdAt) ??
    aliases.map(normalizeIso).find(Boolean) ??
    new Date().toISOString();
  const frozenDay = isValidLocalDay(source.localDay)
    ? source.localDay
    : localDay(createdAt);
  return {
    id: cleanString(source.id) || createId(prefix),
    createdAt,
    localDay: frozenDay,
    deletedAt: normalizeIso(source.deletedAt),
  };
}

function normalizeReps(value) {
  return Number.isSafeInteger(value) && value >= 1 ? value : null;
}

function normalizeHoldSeconds(value) {
  return typeof value === "number" && Number.isFinite(value) && value >= 1
    ? value
    : null;
}

function normalizeSide(value) {
  return SIDES.has(value) ? value : null;
}

function normalizeNote(value) {
  return typeof value === "string" ? value.trim() : "";
}

function normalizeCount(value, { min = 0, integer = true } = {}) {
  if (typeof value !== "number" || !Number.isFinite(value) || value < min) {
    return null;
  }
  return integer ? Math.floor(value) : value;
}

export function createSetRecord(input = {}) {
  const common = commonFields("set", input, [input?.loggedAt]);
  return {
    ...common,
    workoutId: nullableString(input?.workoutId),
    movementId: cleanString(input?.movementId),
    branchId: cleanString(input?.branchId),
    phase: input?.phase,
    reps: normalizeReps(input?.reps),
    holdSeconds: normalizeHoldSeconds(input?.holdSeconds),
    side: normalizeSide(input?.side),
    note: normalizeNote(input?.note),
    // Display alias kept until every reader uses createdAt.
    loggedAt: common.createdAt,
  };
}

export function createWorkoutRecord(input = {}) {
  const common = commonFields("workout", input, [
    input?.completedAt,
    input?.startedAt,
  ]);
  return {
    ...common,
    branchId: cleanString(input?.branchId),
    phase: input?.phase,
    setCount: normalizeCount(input?.setCount) ?? 0,
    notes: normalizeNote(input?.notes),
    startedAt:
      normalizeIso(input?.startedAt) ??
      normalizeIso(input?.completedAt) ??
      common.createdAt,
    completedAt: common.createdAt,
  };
}

export function createSkillSetRecord(input = {}) {
  const common = commonFields("skill-set", input, [input?.loggedAt]);
  return {
    ...common,
    pathId: cleanString(input?.pathId),
    stepId: cleanString(input?.stepId),
    reps: normalizeReps(input?.reps),
    holdSeconds: normalizeHoldSeconds(input?.holdSeconds),
    side: normalizeSide(input?.side),
    note: normalizeNote(input?.note),
    loggedAt: common.createdAt,
  };
}

export function createSkillStepEvent(input = {}) {
  const common = commonFields("skill-step", input);
  return {
    ...common,
    stepId: cleanString(input?.stepId),
    achieved: Boolean(input?.achieved),
  };
}

export function createRunRecord(input = {}) {
  const common = commonFields("run", input, [
    input?.completedAt,
    input?.startedAt,
  ]);
  return {
    ...common,
    activityType: cleanString(input?.activityType),
    workoutId: nullableString(input?.workoutId),
    startedAt: normalizeIso(input?.startedAt) ?? common.createdAt,
    completedAt: common.createdAt,
    durationSeconds: normalizeCount(input?.durationSeconds) ?? 0,
  };
}

export function createFocusEvent(input = {}) {
  const common = commonFields("focus", input);
  return {
    ...common,
    branchId: cleanString(input?.branchId),
    phase: input?.phase,
    source: FOCUS_SOURCES.has(input?.source) ? input.source : "athlete",
  };
}

export function createResetEvent(input = {}) {
  return commonFields("reset", input);
}

// Soft delete: never removes an entry. Already-tombstoned records keep their
// original timestamp. Unknown ids are a no-op and keep the same array length.
export function softDeleteRecord(records, id, deletedAt = new Date()) {
  const at = normalizeIso(deletedAt) ?? new Date().toISOString();
  return asArray(records).map((record) => {
    if (!isObject(record) || record.id !== id || record.deletedAt != null) {
      return record;
    }
    return { ...record, deletedAt: at };
  });
}

// Undo a delete: clears the tombstone on one record. Unknown ids and records
// that are not tombstoned are returned unchanged.
export function restoreRecord(records, id) {
  return asArray(records).map((record) => {
    if (!isObject(record) || record.id !== id || record.deletedAt == null) {
      return record;
    }
    return { ...record, deletedAt: null };
  });
}

export function latestResetAt(resetEvents) {
  let latest = null;
  let latestMs = -Infinity;
  for (const event of asArray(resetEvents)) {
    if (!isObject(event) || event.deletedAt != null) continue;
    const iso = normalizeIso(event.createdAt);
    if (!iso) continue;
    const ms = Date.parse(iso);
    if (ms > latestMs) {
      latestMs = ms;
      latest = iso;
    }
  }
  return latest;
}

function isVisibleRecord(record, resetAt) {
  if (!isObject(record) || record.deletedAt != null) return false;
  if (!resetAt) return true;
  const created = normalizeIso(record.createdAt);
  return Boolean(created) && Date.parse(created) >= Date.parse(resetAt);
}

// Every screen and derived helper reads through this. It filters tombstones and
// records archived before the latest reset. `resetAt` is returned so callers
// can pass the same boundary into the progression engine.
export function visibleRecords(state) {
  const source = isObject(state) ? state : {};
  const resetAt = latestResetAt(source.resetEvents);
  const visible = (records) =>
    asArray(records).filter((record) => isVisibleRecord(record, resetAt));
  return {
    sets: visible(source.sets),
    workouts: visible(source.workouts),
    skillSets: visible(source.skillSets),
    skillStepEvents: visible(source.skillStepEvents),
    runs: visible(source.runs),
    focusEvents: visible(source.focusEvents),
    resetAt,
  };
}

// Current self-declared skill achievement is the latest append-only event for
// each step. Target-based derived achievement is a later, coach-owned slice.
export function achievedSkillStepIds(events) {
  const latest = new Map();
  asArray(events).forEach((event, index) => {
    if (!isObject(event) || event.deletedAt != null || !event.stepId) return;
    const ms = Date.parse(event.createdAt ?? "");
    const stamp = Number.isFinite(ms) ? ms : -Infinity;
    const previous = latest.get(event.stepId);
    if (!previous || stamp >= previous.stamp) {
      latest.set(event.stepId, { stamp, achieved: event.achieved === true, index });
    }
  });
  return new Set(
    [...latest.entries()]
      .filter(([, value]) => value.achieved)
      .map(([stepId]) => stepId),
  );
}

export const RECORD_BRANCH_IDS = BRANCH_IDS;
export const RECORD_SIDES = SIDES;
export const RECORD_FOCUS_SOURCES = FOCUS_SOURCES;
