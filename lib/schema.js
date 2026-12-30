import { BRANCH_ORDER } from "../data/branches.js";
import { isValidLocalDay } from "./records.js";

// Hand-written validators for schema v8. No dependency, no coercion: a record
// passes only when every stored field already has the approved shape.

const BRANCH_IDS = new Set(BRANCH_ORDER);
const SIDES = new Set(["left", "right"]);
const FOCUS_SOURCES = new Set(["athlete", "coach", "placement"]);

const TYPE_ALIASES = {
  sets: "set",
  workouts: "workout",
  skillSets: "skillSet",
  skillStepEvents: "skillStepEvent",
  runs: "run",
  focusEvents: "focusEvent",
  resetEvents: "resetEvent",
};

function isObject(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function isText(value) {
  return typeof value === "string" && value.length > 0;
}

function isIso(value) {
  return typeof value === "string" && Number.isFinite(Date.parse(value));
}

function isBranch(value) {
  return BRANCH_IDS.has(value);
}

function isPhase(value) {
  return Number.isInteger(value) && value >= 1 && value <= 6;
}

function isNullableText(value) {
  return value === null || isText(value);
}

function isMetric(value) {
  return value === null || (typeof value === "number" && Number.isFinite(value) && value >= 1);
}

function isReps(value) {
  return value === null || (Number.isSafeInteger(value) && value >= 1);
}

function isSide(value) {
  return value === null || SIDES.has(value);
}

function isCount(value) {
  return Number.isSafeInteger(value) && value >= 0;
}

function hasCommon(record) {
  return (
    isObject(record) &&
    isText(record.id) &&
    isIso(record.createdAt) &&
    isValidLocalDay(record.localDay) &&
    (record.deletedAt === null || isIso(record.deletedAt))
  );
}

export function validateRecord(type, record) {
  const kind = TYPE_ALIASES[type] ?? type;
  if (!hasCommon(record)) return false;

  switch (kind) {
    case "set":
      return (
        isNullableText(record.workoutId) &&
        isText(record.movementId) &&
        isBranch(record.branchId) &&
        isPhase(record.phase) &&
        isReps(record.reps) &&
        isMetric(record.holdSeconds) &&
        isSide(record.side) &&
        typeof record.note === "string" &&
        isIso(record.loggedAt)
      );
    case "workout":
      return (
        isBranch(record.branchId) &&
        isPhase(record.phase) &&
        isCount(record.setCount) &&
        typeof record.notes === "string" &&
        isIso(record.startedAt) &&
        isIso(record.completedAt)
      );
    case "skillSet":
      return (
        isText(record.pathId) &&
        isText(record.stepId) &&
        isReps(record.reps) &&
        isMetric(record.holdSeconds) &&
        isSide(record.side) &&
        typeof record.note === "string" &&
        isIso(record.loggedAt)
      );
    case "skillStepEvent":
      return isText(record.stepId) && typeof record.achieved === "boolean";
    case "run":
      return (
        isText(record.activityType) &&
        isNullableText(record.workoutId) &&
        isIso(record.startedAt) &&
        isIso(record.completedAt) &&
        isCount(record.durationSeconds)
      );
    case "focusEvent":
      return (
        isBranch(record.branchId) &&
        isPhase(record.phase) &&
        FOCUS_SOURCES.has(record.source)
      );
    case "resetEvent":
      return true;
    default:
      return false;
  }
}

export const RECORD_COLLECTIONS = [
  ["sets", "set"],
  ["workouts", "workout"],
  ["skillSets", "skillSet"],
  ["skillStepEvents", "skillStepEvent"],
  ["runs", "run"],
  ["focusEvents", "focusEvent"],
  ["resetEvents", "resetEvent"],
];
