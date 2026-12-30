import { getBenchmark, getMovement } from "../data/branches.js";
import { asArray } from "./dataWarnings.js";
import {
  createFocusEvent,
  createResetEvent,
  createRunRecord,
  createSetRecord,
  createSkillSetRecord,
  createSkillStepEvent,
  createWorkoutRecord,
  normalizeIso,
} from "./records.js";
import { validateRecord } from "./schema.js";

// v7 -> v8 migration. Beta data is not preserved after beta: this only has to
// keep good records usable and avoid crashing on missing or malformed values.
// Unusable entries are skipped rather than poisoning every future read.

function isObject(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function tombstone(value, nowIso) {
  if (value === null || value === undefined) return null;
  return normalizeIso(value) ?? nowIso;
}

function keepValid(type, record, factory, input) {
  let candidate;
  try {
    candidate = factory(input);
  } catch {
    candidate = record;
  }
  return validateRecord(type, candidate) ? candidate : null;
}

function migrateSet(set, nowIso) {
  if (!isObject(set)) return null;
  let movementId = set.movementId;
  // Older logs may point at a movement that no longer exists. Re-point the
  // record at its phase benchmark instead of dropping or orphaning it.
  if (!movementId || !getMovement(movementId)) {
    movementId = getBenchmark(set.branchId, set.phase)?.id ?? movementId ?? null;
  }
  const input = {
    ...set,
    movementId,
    createdAt: normalizeIso(set.createdAt) ?? normalizeIso(set.loggedAt) ?? nowIso,
    deletedAt: tombstone(set.deletedAt, nowIso),
  };
  return keepValid("set", set, createSetRecord, input);
}

function migrateWorkout(workout, nowIso) {
  if (!isObject(workout)) return null;
  return keepValid("workout", workout, createWorkoutRecord, {
    ...workout,
    createdAt:
      normalizeIso(workout.createdAt) ??
      normalizeIso(workout.completedAt) ??
      normalizeIso(workout.startedAt) ??
      nowIso,
    deletedAt: tombstone(workout.deletedAt, nowIso),
  });
}

function migrateSkillSet(set, nowIso) {
  if (!isObject(set)) return null;
  return keepValid("skillSet", set, createSkillSetRecord, {
    ...set,
    createdAt: normalizeIso(set.createdAt) ?? normalizeIso(set.loggedAt) ?? nowIso,
    deletedAt: tombstone(set.deletedAt, nowIso),
  });
}

function migrateSkillEvent(event, nowIso) {
  if (!isObject(event)) return null;
  return keepValid("skillStepEvent", event, createSkillStepEvent, {
    ...event,
    createdAt: normalizeIso(event.createdAt) ?? nowIso,
    deletedAt: tombstone(event.deletedAt, nowIso),
  });
}

function migrateRun(run, nowIso) {
  if (!isObject(run)) return null;
  return keepValid("run", run, createRunRecord, {
    ...run,
    createdAt:
      normalizeIso(run.createdAt) ??
      normalizeIso(run.completedAt) ??
      normalizeIso(run.startedAt) ??
      nowIso,
    deletedAt: tombstone(run.deletedAt, nowIso),
  });
}

function migrateFocusEvent(event, nowIso) {
  if (!isObject(event)) return null;
  // Do not let a malformed source become an athlete placement by accident.
  if (!["athlete", "coach", "placement"].includes(event.source)) return null;
  return keepValid("focusEvent", event, createFocusEvent, {
    ...event,
    createdAt: normalizeIso(event.createdAt) ?? nowIso,
    deletedAt: tombstone(event.deletedAt, nowIso),
  });
}

function migrateResetEvent(event, nowIso) {
  if (!isObject(event)) return null;
  return keepValid("resetEvent", event, createResetEvent, {
    ...event,
    createdAt: normalizeIso(event.createdAt) ?? nowIso,
  });
}

function migrateActiveRun(run, nowMs) {
  if (!isObject(run)) return null;
  if (typeof run.id !== "string" || run.id.length === 0) return null;
  if (typeof run.activityType !== "string" || run.activityType.length === 0) {
    return null;
  }
  const startedAt = normalizeIso(run.startedAt);
  if (!startedAt) return null;
  const elapsed = Number.isFinite(run.elapsedMs) && run.elapsedMs >= 0
    ? run.elapsedMs
    : 0;
  const segment =
    typeof run.segmentStartedAt === "number" &&
    Number.isFinite(run.segmentStartedAt)
      ? run.segmentStartedAt
      : null;
  return {
    id: run.id,
    activityType: run.activityType,
    workoutId: typeof run.workoutId === "string" ? run.workoutId : null,
    startedAt,
    elapsedMs:
      elapsed + (segment === null ? 0 : Math.max(0, nowMs - segment)),
    segmentStartedAt: null,
  };
}

export function emptySessionState() {
  return {
    sets: [],
    workouts: [],
    skillSets: [],
    skillStepEvents: [],
    runs: [],
    focusEvents: [],
    resetEvents: [],
    activeRun: null,
    activeWorkout: null,
  };
}

export function migrateActiveWorkout(workout, nowMs) {
  if (!isObject(workout)) return null;
  if (typeof workout.workoutId !== "string" || workout.workoutId.length === 0) return null;
  if (typeof workout.branchId !== "string" || workout.branchId.length === 0) return null;
  if (!Number.isInteger(workout.phase) || workout.phase < 1 || workout.phase > 6) return null;

  const startedAt = normalizeIso(workout.startedAt);
  if (!startedAt) return null;
  const ageMs = nowMs - Date.parse(startedAt);
  if (!Number.isFinite(ageMs) || ageMs < 0 || ageMs >= 6 * 60 * 60 * 1000) return null;

  return {
    workoutId: workout.workoutId,
    branchId: workout.branchId,
    phase: workout.phase,
    exerciseIndex:
      Number.isInteger(workout.exerciseIndex) && workout.exerciseIndex >= 0
        ? workout.exerciseIndex
        : 0,
    setNumber:
      Number.isInteger(workout.setNumber) && workout.setNumber >= 1
        ? workout.setNumber
        : 1,
    side:
      workout.side === "left" || workout.side === "right" ? workout.side : null,
    setsLogged:
      Number.isInteger(workout.setsLogged) && workout.setsLogged >= 0
        ? workout.setsLogged
        : 0,
    restEndsAt:
      typeof workout.restEndsAt === "number" && Number.isFinite(workout.restEndsAt)
        ? workout.restEndsAt
        : null,
    pendingAction:
      workout.pendingAction === "finish" || workout.pendingAction === "next-exercise"
        ? workout.pendingAction
        : null,
    startedAt,
  };
}

export function migrateSessionState(persisted, version = 7, now = new Date()) {
  const next = emptySessionState();
  if (!isObject(persisted)) return next;

  const date = now instanceof Date ? now : new Date(now);
  const nowMs = Number.isNaN(date.getTime()) ? Date.now() : date.getTime();
  const nowIso = new Date(nowMs).toISOString();
  const fromVersion = Number.isFinite(version) ? version : 7;

  const migratedSets = asArray(persisted.sets)
    .map((set) => migrateSet(set, nowIso))
    .filter(Boolean);
  next.sets = migratedSets;

  next.workouts = asArray(persisted.workouts)
    .map((workout) => migrateWorkout(workout, nowIso))
    .filter(Boolean);

  next.skillSets = asArray(persisted.skillSets)
    .map((set) => migrateSkillSet(set, nowIso))
    .filter(Boolean);

  const existingSkillEvents = asArray(persisted.skillStepEvents)
    .map((event) => migrateSkillEvent(event, nowIso))
    .filter(Boolean);
  next.skillStepEvents = existingSkillEvents;

  if (fromVersion < 8) {
    const represented = new Set(existingSkillEvents.map((event) => event.stepId));
    const legacyCompleted = Array.isArray(persisted.completedSkillSteps)
      ? persisted.completedSkillSteps
      : [];
    for (const stepId of legacyCompleted) {
      if (typeof stepId !== "string" || stepId.length === 0) continue;
      if (represented.has(stepId)) continue;
      represented.add(stepId);
      const migrated = migrateSkillEvent(
        { stepId, achieved: true, createdAt: nowIso },
        nowIso,
      );
      if (migrated) next.skillStepEvents.push(migrated);
    }
  }

  next.runs = asArray(persisted.runs)
    .map((run) => migrateRun(run, nowIso))
    .filter(Boolean);

  next.focusEvents = asArray(persisted.focusEvents)
    .map((event) => migrateFocusEvent(event, nowIso))
    .filter(Boolean);

  next.resetEvents = asArray(persisted.resetEvents)
    .map((event) => migrateResetEvent(event, nowIso))
    .filter(Boolean);

  next.activeRun = migrateActiveRun(persisted.activeRun, nowMs);
  next.activeWorkout = migrateActiveWorkout(persisted.activeWorkout, nowMs);
  return next;
}
