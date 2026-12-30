import test from "node:test";
import assert from "node:assert/strict";

import { getBenchmark } from "../data/branches.js";
import { localDay, isValidLocalDay } from "../lib/records.js";
import {
  achievedSkillStepIds,
  createFocusEvent,
  createResetEvent,
  createRunRecord,
  createSetRecord,
  createSkillSetRecord,
  createSkillStepEvent,
  createWorkoutRecord,
  restoreRecord,
  softDeleteRecord,
  visibleRecords,
} from "../lib/records.js";
import { recentFirst, recentSetsInPhase } from "../lib/progress.js";
import { SKILL_STEPS } from "../data/skills.js";
import { RECORD_COLLECTIONS, validateRecord } from "../lib/schema.js";
import {
  migrateActiveWorkout,
  migrateSessionState,
} from "../lib/migrations.js";
import {
  CALIIXTE_EXPORT_VERSION,
  createDataExport,
  serializeDataExport,
} from "../lib/exportData.js";
import { useSessionStore } from "../store/useSessionStore.js";

const FIXED_NOW = new Date("2026-03-02T12:00:00.000Z");

function sampleSet(overrides = {}) {
  return createSetRecord({
    id: "set-1",
    workoutId: "workout-1",
    movementId: "push-incline",
    branchId: "push",
    phase: 1,
    reps: 15,
    holdSeconds: null,
    side: null,
    note: "  solid  ",
    createdAt: "2026-03-01T10:00:00.000Z",
    localDay: "2026-03-01",
    ...overrides,
  });
}

test("export snapshot is versioned, JSON-safe, and excludes malformed records", () => {
  const deletedSet = { ...sampleSet(), deletedAt: "2026-03-02T12:00:00.000Z" };
  const snapshot = createDataExport({
    profile: { name: "Temi", theme: "dark" },
    session: {
      sets: [deletedSet, { id: "bad", reps: 1 }],
      workouts: [createWorkoutRecord({ id: "workout-1", branchId: "push", phase: 1, setCount: 3 })],
      skillSets: [],
      skillStepEvents: [],
      runs: [],
      focusEvents: [],
      resetEvents: [],
      activeWorkout: { workoutId: "workout-1", branchId: "push", phase: 1, exerciseIndex: 0, setNumber: 2 },
      activeRun: { id: "run-1", activityType: "run", startedAt: "2026-03-02T12:00:00.000Z" },
    },
    exportedAt: FIXED_NOW,
  });

  assert.equal(snapshot.schemaVersion, CALIIXTE_EXPORT_VERSION);
  assert.equal(snapshot.app, "Caliixte");
  assert.equal(snapshot.exportedAt, FIXED_NOW.toISOString());
  assert.deepEqual(snapshot.profile, { name: "Temi", theme: "dark" });
  assert.equal(snapshot.activeState.activeWorkout.workoutId, "workout-1");
  assert.equal(snapshot.activeState.activeRun.id, "run-1");
  assert.equal(snapshot.records.sets.length, 1);
  assert.equal(snapshot.records.sets[0].deletedAt, deletedSet.deletedAt);
  assert.equal(snapshot.records.workouts.length, 1);
  const serialized = serializeDataExport(snapshot);
  assert.equal(JSON.parse(serialized).schemaVersion, CALIIXTE_EXPORT_VERSION);
  for (const [collection, kind] of RECORD_COLLECTIONS) {
    for (const record of snapshot.records[collection]) {
      assert.equal(validateRecord(kind, record), true, `${collection} record should validate`);
    }
  }
});

test("19. every factory output passes validateRecord", () => {
  const records = [
    ["set", sampleSet()],
    [
      "workout",
      createWorkoutRecord({
        id: "workout-1",
        branchId: "push",
        phase: 1,
        setCount: 3,
        notes: "ok",
        startedAt: "2026-03-01T09:00:00.000Z",
        completedAt: "2026-03-01T09:20:00.000Z",
      }),
    ],
    [
      "skillSet",
      createSkillSetRecord({
        id: "skill-set-1",
        pathId: "path-1",
        stepId: "straight-arm-plank",
        reps: null,
        holdSeconds: 20,
        side: null,
        note: "",
        createdAt: "2026-03-01T10:00:00.000Z",
        localDay: "2026-03-01",
      }),
    ],
    [
      "skillStepEvent",
      createSkillStepEvent({
        id: "skill-step-1",
        stepId: "straight-arm-plank",
        achieved: true,
        createdAt: "2026-03-01T10:00:00.000Z",
        localDay: "2026-03-01",
      }),
    ],
    [
      "run",
      createRunRecord({
        id: "run-1",
        activityType: "run",
        workoutId: null,
        startedAt: "2026-03-01T10:00:00.000Z",
        completedAt: "2026-03-01T10:10:00.000Z",
        durationSeconds: 600,
      }),
    ],
    [
      "focusEvent",
      createFocusEvent({
        id: "focus-1",
        branchId: "push",
        phase: 3,
        source: "coach",
        createdAt: "2026-03-01T10:00:00.000Z",
        localDay: "2026-03-01",
      }),
    ],
    [
      "resetEvent",
      createResetEvent({
        id: "reset-1",
        createdAt: "2026-03-01T10:00:00.000Z",
        localDay: "2026-03-01",
      }),
    ],
  ];

  for (const [type, record] of records) {
    assert.equal(validateRecord(type, record), true, `${type} should validate`);
    assert.equal(validateRecord(`${type}s`, record), true, `${type} plural alias`);
    assert.equal(record.deletedAt, null);
    assert.match(record.createdAt, /^\d{4}-\d{2}-\d{2}T/);
    assert.equal(isValidLocalDay(record.localDay), true);
  }

  assert.equal(records[0][1].loggedAt, records[0][1].createdAt);
  assert.equal(records[0][1].note, "solid");
  assert.equal(validateRecord("set", { ...records[0][1], localDay: "2026-02-30" }), false);
  assert.equal(validateRecord("set", { ...records[0][1], reps: 1.5 }), false);
  assert.equal(validateRecord("set", { ...records[0][1], side: "both" }), false);
  assert.equal(validateRecord("focusEvent", { ...records[5][1], source: "other" }), false);
  assert.equal(validateRecord("unknown", records[0][1]), false);
  assert.equal(validateRecord("set", null), false);
});

test("20a. v7 to v8 migration handles empty and missing state without throwing", () => {
  for (const input of [
    undefined,
    null,
    42,
    "broken",
    [],
    {},
    { sets: null, workouts: "nope", skillSets: 9, runs: {}, activeRun: "no" },
  ]) {
    let migrated;
    assert.doesNotThrow(() => {
      migrated = migrateSessionState(input, 7, FIXED_NOW);
    });
    for (const key of [
      "sets",
      "workouts",
      "skillSets",
      "skillStepEvents",
      "runs",
      "focusEvents",
      "resetEvents",
    ]) {
      assert.deepEqual(migrated[key], [], `${key} should be an empty array`);
    }
    assert.equal(migrated.activeRun, null);
    assert.equal("completedSkillSteps" in migrated, false);
  }
});

test("20b. v7 to v8 migration preserves good legacy records and active run timing", () => {
  const loggedAt = "2026-03-01T10:00:00.000Z";
  const completedAt = "2026-03-01T10:20:00.000Z";
  const v7 = {
    sets: [
      {
        id: "set-old",
        workoutId: "workout-old",
        movementId: "push-incline",
        branchId: "push",
        phase: 1,
        reps: "15",
        holdSeconds: null,
        note: "legacy",
        loggedAt,
      },
      {
        id: "set-old-movement",
        movementId: "removed-old-id",
        branchId: "push",
        phase: 1,
        reps: 15,
        holdSeconds: null,
        note: "",
        loggedAt,
      },
    ],
    workouts: [
      {
        id: "workout-old",
        branchId: "push",
        phase: 1,
        setCount: 3,
        notes: "done",
        completedAt,
      },
    ],
    skillSets: [
      {
        id: "skill-set-old",
        pathId: "plank-path",
        stepId: "straight-arm-plank",
        reps: null,
        holdSeconds: 20,
        note: "",
        loggedAt,
      },
    ],
    completedSkillSteps: ["straight-arm-plank", "l-sit"],
    runs: [
      {
        id: "run-old",
        activityType: "run",
        workoutId: null,
        startedAt: "2026-03-01T11:00:00.000Z",
        completedAt: "2026-03-01T11:01:05.000Z",
        durationSeconds: 65,
      },
    ],
    activeRun: {
      id: "run-active",
      activityType: "run",
      workoutId: null,
      startedAt: "2026-03-02T11:59:00.000Z",
      elapsedMs: 2000,
      segmentStartedAt: FIXED_NOW.getTime() - 5000,
    },
  };
  const userId = "athlete-keeps-their-own-data";
  v7.userId = userId;

  const migrated = migrateSessionState(v7, 7, FIXED_NOW);
  assert.equal(migrated.userId, undefined);
  assert.equal(migrated.sets.length, 2);
  assert.equal(migrated.sets[0].id, "set-old");
  assert.equal(migrated.sets[0].createdAt, loggedAt);
  assert.equal(migrated.sets[0].loggedAt, loggedAt);
  assert.equal(migrated.sets[0].localDay, localDay(loggedAt));
  assert.equal(migrated.sets[0].deletedAt, null);
  assert.equal(migrated.sets[0].side, null);
  // String reps are malformed and become a failed attempt, not proof.
  assert.equal(migrated.sets[0].reps, null);
  assert.equal(migrated.sets[1].movementId, "push-incline");

  assert.equal(migrated.workouts.length, 1);
  assert.equal(migrated.workouts[0].createdAt, completedAt);
  assert.equal(migrated.workouts[0].startedAt, completedAt);
  assert.equal(migrated.workouts[0].localDay, localDay(completedAt));
  assert.equal(migrated.workouts[0].deletedAt, null);

  assert.equal(migrated.skillSets.length, 1);
  assert.equal(migrated.skillSets[0].createdAt, loggedAt);
  assert.equal(migrated.skillSets[0].localDay, localDay(loggedAt));
  assert.equal(migrated.skillSets[0].side, null);

  assert.equal(migrated.skillStepEvents.length, 2);
  assert.deepEqual(achievedSkillStepIds(migrated.skillStepEvents), new Set(["straight-arm-plank", "l-sit"]));
  for (const event of migrated.skillStepEvents) {
    assert.equal(validateRecord("skillStepEvent", event), true);
  }

  assert.equal(migrated.runs.length, 1);
  assert.equal(migrated.runs[0].durationSeconds, 65);
  assert.equal(migrated.runs[0].deletedAt, null);
  assert.equal(migrated.runs[0].localDay, localDay("2026-03-01T11:01:05.000Z"));

  assert.deepEqual(migrated.activeRun, {
    id: "run-active",
    activityType: "run",
    workoutId: null,
    startedAt: "2026-03-02T11:59:00.000Z",
    elapsedMs: 7000,
    segmentStartedAt: null,
  });

  for (const [collection, type] of [
    ["sets", "set"],
    ["workouts", "workout"],
    ["skillSets", "skillSet"],
    ["skillStepEvents", "skillStepEvent"],
    ["runs", "run"],
  ]) {
    for (const record of migrated[collection]) {
      assert.equal(validateRecord(type, record), true, `${type} migrated valid`);
    }
  }
  // Migration builds a new state; original in-memory objects are not mutated.
  assert.equal(v7.sets[0].localDay, undefined);
  assert.equal(v7.completedSkillSteps.length, 2);
});

test("20c. v7 to v8 migration tolerates malformed entries and keeps only valid records", () => {
  const malformed = {
    sets: [
      null,
      42,
      {},
      {
        id: "bad-set",
        movementId: "push-incline",
        branchId: "push",
        phase: 1,
        reps: "not-a-number",
        holdSeconds: Infinity,
        side: "both",
        loggedAt: "not-a-date",
      },
      {
        id: "bad-branch",
        movementId: "push-incline",
        branchId: "nope",
        phase: 1,
        reps: 15,
        loggedAt: "2026-03-01T10:00:00.000Z",
      },
    ],
    workouts: [{ id: "bad-workout", branchId: "push", phase: 99 }],
    skillSets: [{ id: "bad-skill", stepId: 7 }],
    runs: [{ id: "bad-run" }, null],
    completedSkillSteps: [null, 42, "", "l-sit", "l-sit"],
    focusEvents: [
      { id: "bad-focus", branchId: "push", phase: 4, source: "hacker", createdAt: "2026-03-01T10:00:00.000Z" },
      null,
    ],
    resetEvents: ["not-an-event", null],
    activeRun: { id: "too-broken" },
  };

  let migrated;
  assert.doesNotThrow(() => {
    migrated = migrateSessionState(malformed, 7, FIXED_NOW);
  });
  assert.equal(migrated.activeRun, null);
  assert.equal(migrated.workouts.length, 0);
  assert.equal(migrated.skillSets.length, 0);
  assert.equal(migrated.runs.length, 0);
  assert.equal(migrated.focusEvents.length, 0);
  assert.equal(migrated.resetEvents.length, 0);
  assert.equal(migrated.sets.length, 1);
  assert.equal(validateRecord("set", migrated.sets[0]), true);
  assert.equal(migrated.sets[0].reps, null);
  assert.equal(migrated.sets[0].holdSeconds, null);
  assert.equal(migrated.sets[0].side, null);
  assert.deepEqual(
    migrated.skillStepEvents.map((event) => event.stepId),
    ["l-sit"],
  );
  for (const event of migrated.skillStepEvents) {
    assert.equal(validateRecord("skillStepEvent", event), true);
  }
});

test("25. activeWorkout serializes and restores exercise, set, and side", () => {
  const startedAt = "2026-12-26T12:00:00.000Z";
  const nowMs = Date.parse("2026-12-26T14:00:00.000Z");
  const restored = migrateActiveWorkout(
    {
      workoutId: "workout-25",
      branchId: "push",
      phase: 4,
      exerciseIndex: 1,
      setNumber: 3,
      side: "right",
      setsLogged: 4,
      restEndsAt: nowMs + 90000,
      pendingAction: null,
      startedAt,
    },
    nowMs,
  );

  assert.deepEqual(
    {
      workoutId: restored.workoutId,
      branchId: restored.branchId,
      phase: restored.phase,
      exerciseIndex: restored.exerciseIndex,
      setNumber: restored.setNumber,
      side: restored.side,
      setsLogged: restored.setsLogged,
      restEndsAt: restored.restEndsAt,
      pendingAction: restored.pendingAction,
      startedAt: restored.startedAt,
    },
    {
      workoutId: "workout-25",
      branchId: "push",
      phase: 4,
      exerciseIndex: 1,
      setNumber: 3,
      side: "right",
      setsLogged: 4,
      restEndsAt: nowMs + 90000,
      pendingAction: null,
      startedAt,
    },
  );

  assert.equal(
    migrateActiveWorkout(
      {
        workoutId: "workout-expired",
        branchId: "push",
        phase: 1,
        startedAt: "2026-12-25T12:00:00.000Z",
      },
      nowMs,
    ),
    null,
  );

  assert.equal(
    migrateActiveWorkout(
      { workoutId: "bad", branchId: "push", phase: 99, startedAt },
      nowMs,
    ),
    null,
  );
});

test("ending an active workout clears only its resumable state and preserves logged sets", () => {
  const store = useSessionStore;
  const keepSet = sampleSet({ id: "set-kept-after-end" });
  store.setState({
    sets: [keepSet],
    workouts: [],
    skillSets: [],
    skillStepEvents: [],
    runs: [],
    focusEvents: [],
    resetEvents: [],
    activeRun: null,
    activeWorkout: null,
  });
  store.getState().startActiveWorkout({
    workoutId: "workout-abandoned",
    branchId: "push",
    phase: 1,
    exerciseIndex: 1,
    setNumber: 2,
    setsLogged: 1,
  });

  assert.ok(store.getState().activeWorkout);
  store.getState().discardActiveWorkout();
  assert.equal(store.getState().activeWorkout, null);
  assert.deepEqual(store.getState().sets, [keepSet]);
  assert.equal(store.getState().workouts.length, 0);
});

test("21. soft delete keeps log length unchanged and sets one tombstone", () => {
  const records = [
    sampleSet({ id: "set-a" }),
    sampleSet({ id: "set-b", localDay: "2026-03-02" }),
  ];
  const deletedAt = "2026-03-03T00:00:00.000Z";
  const after = softDeleteRecord(records, "set-a", deletedAt);
  assert.equal(after.length, 2);
  assert.equal(after[0].id, "set-a");
  assert.equal(after[0].deletedAt, deletedAt);
  assert.equal(after[1].deletedAt, null);
  assert.equal(records[0].deletedAt, null);

  const again = softDeleteRecord(after, "set-a", "2026-03-04T00:00:00.000Z");
  assert.equal(again[0].deletedAt, deletedAt, "existing tombstone is preserved");
  assert.equal(softDeleteRecord(records, "missing", deletedAt).length, 2);
  assert.equal(visibleRecords({ sets: after }).sets.length, 1);

  // Undo clears only the tombstone and never inserts or removes rows.
  const restored = restoreRecord(after, "set-a");
  assert.equal(restored.length, 2);
  assert.equal(restored[0].deletedAt, null);
  assert.equal(restored[1].deletedAt, null);
  assert.equal(visibleRecords({ sets: restored }).sets.length, 2);
  assert.equal(after[0].deletedAt, deletedAt, "original remains tombstoned");
  assert.deepEqual(restoreRecord(restored, "missing"), restored);
});

test("21b. store removeSet, removeSkillSet, removeRun and removeWorkout are soft deletes", () => {
  const store = useSessionStore;
  store.setState({
    sets: [],
    workouts: [],
    skillSets: [],
    skillStepEvents: [],
    runs: [],
    focusEvents: [],
    resetEvents: [],
    activeRun: null,
  });

  const setRecord = store.getState().logSet({
    workoutId: null,
    movementId: "push-incline",
    branchId: "push",
    phase: 1,
    reps: 15,
    holdSeconds: null,
    note: "",
  });
  assert.equal(validateRecord("set", setRecord), true);
  assert.equal(setRecord.localDay, localDay(new Date(setRecord.createdAt)));
  assert.equal(setRecord.side, null);

  const skillRecord = store.getState().logSkillSet({
    pathId: "path-1",
    stepId: "straight-arm-plank",
    reps: null,
    holdSeconds: 20,
    side: null,
    note: "",
  });
  assert.equal(validateRecord("skillSet", skillRecord), true);
  assert.equal(skillRecord.side, null);

  const workoutRecord = store.getState().completeWorkout({
    id: "workout-store-test",
    branchId: "push",
    phase: 1,
    setCount: 1,
    notes: "",
  });
  assert.equal(validateRecord("workout", workoutRecord), true);

  store.getState().startRun("run");
  const runRecord = store.getState().finishRun();
  assert.equal(validateRecord("run", runRecord), true);
  assert.equal(store.getState().activeRun, null);

  store.getState().removeSet(setRecord.id);
  let state = store.getState();
  assert.equal(state.sets.length, 1);
  assert.ok(state.sets[0].deletedAt);
  const firstTombstone = state.sets[0].deletedAt;
  store.getState().removeSet(setRecord.id);
  assert.equal(store.getState().sets[0].deletedAt, firstTombstone);

  store.getState().removeSkillSet(skillRecord.id);
  store.getState().removeRun(runRecord.id);
  store.getState().removeWorkout(workoutRecord.id);
  state = store.getState();
  assert.equal(state.skillSets.length, 1);
  assert.ok(state.skillSets[0].deletedAt);
  assert.equal(state.runs.length, 1);
  assert.ok(state.runs[0].deletedAt);
  assert.equal(state.workouts.length, 1);
  assert.ok(state.workouts[0].deletedAt);

  const visible = visibleRecords(state);
  assert.deepEqual(visible.sets, []);
  assert.deepEqual(visible.skillSets, []);
  assert.deepEqual(visible.runs, []);
  assert.deepEqual(visible.workouts, []);

  // Skill achievement corrections are appended, never mutated in place.
  store.getState().setSkillStepAchieved("straight-arm-plank", true);
  store.getState().setSkillStepAchieved("straight-arm-plank", false);
  store.getState().setSkillStepAchieved("l-sit", true);
  state = store.getState();
  assert.equal(state.skillStepEvents.length, 3);
  assert.deepEqual(
    achievedSkillStepIds(visibleRecords(state).skillStepEvents),
    new Set(["l-sit"]),
  );
  assert.equal("completedSkillSteps" in state, false);

  // Soft reset appends an event and keeps raw archived records in place.
  // Pin the old record to a past day so the boundary is deterministic.
  store.setState({
    sets: state.sets.map((record) => ({
      ...record,
      createdAt: "2020-01-01T10:00:00.000Z",
      loggedAt: "2020-01-01T10:00:00.000Z",
      localDay: "2020-01-01",
    })),
  });
  state = store.getState();
  const beforeResetRawSets = state.sets.length;
  const event = store.getState().resetProgress();
  assert.equal(validateRecord("resetEvent", event), true);
  state = store.getState();
  assert.equal(state.sets.length, beforeResetRawSets);
  assert.equal(state.resetEvents.length, 1);
  assert.deepEqual(visibleRecords(state).sets, []);
  const afterReset = store.getState().logSet({
    workoutId: null,
    movementId: "push-incline",
    branchId: "push",
    phase: 1,
    reps: 15,
    holdSeconds: null,
    note: "",
  });
  assert.equal(visibleRecords(store.getState()).sets.length, 1);
  assert.equal(visibleRecords(store.getState()).sets[0].id, afterReset.id);
});

test("21c. store restore actions lift tombstones and progression updates after focus events", () => {
  const store = useSessionStore;
  store.setState({
    sets: [],
    workouts: [],
    skillSets: [],
    skillStepEvents: [],
    runs: [],
    focusEvents: [],
    resetEvents: [],
    activeRun: null,
  });

  const first = store.getState().logSet({
    movementId: "push-incline",
    branchId: "push",
    phase: 1,
    reps: 15,
  });
  store.getState().removeSet(first.id);
  assert.equal(visibleRecords(store.getState()).sets.length, 0);
  store.getState().restoreSet(first.id);
  assert.equal(visibleRecords(store.getState()).sets.length, 1);
  assert.equal(store.getState().sets.length, 1);

  const focus = store.getState().setFocusPhase("push", 3, "athlete");
  assert.equal(validateRecord("focusEvent", focus), true);
  assert.equal(focus.source, "athlete");
  const state = store.getState();
  assert.equal(state.focusEvents.length, 1);
  assert.equal(visibleRecords(state).focusEvents.length, 1);

  // Invalid phases never create an event or mutate the log.
  assert.equal(store.getState().setFocusPhase("push", 7), null);
  assert.equal(store.getState().focusEvents.length, 1);
});

test("21d. recent history helpers are newest first, limited, and skip tombstones", () => {
  const old = sampleSet({ id: "set-old", createdAt: "2026-03-01T10:00:00.000Z" });
  const newer = sampleSet({ id: "set-new", createdAt: "2026-03-03T10:00:00.000Z", localDay: "2026-03-03" });
  const deleted = sampleSet({ id: "set-del", createdAt: "2026-03-04T10:00:00.000Z", localDay: "2026-03-04", deletedAt: "2026-03-04T11:00:00.000Z" });
  const otherPhase = sampleSet({ id: "set-p2", phase: 2, createdAt: "2026-03-05T10:00:00.000Z", localDay: "2026-03-05" });
  const sets = [old, deleted, newer, otherPhase];

  assert.deepEqual(recentFirst(sets, 2).map((record) => record.id), ["set-p2", "set-new"]);
  assert.deepEqual(
    recentSetsInPhase(sets, "push", 1, 5).map((record) => record.id),
    ["set-new", "set-old"],
  );
  assert.equal(recentSetsInPhase(sets, "push", 1, 1).length, 1);
});

test("unilateral skill steps carry perSide so practice prompts Left then Right", () => {
  for (const id of [
    "one-leg-elbow-lever",
    "one-leg-planche",
    "box-pistol-squat",
    "assisted-pistol-squat",
    "elevated-pistol-squat",
    "pistol-squat-negative",
    "full-pistol-squat",
  ]) {
    assert.equal(SKILL_STEPS[id].perSide, true, `${id} is per side`);
  }
  assert.notEqual(SKILL_STEPS["straight-arm-plank"].perSide, true);
});

test("22. localDay is frozen on the record even if the process timezone changes", () => {
  const originalTz = process.env.TZ;
  try {
    process.env.TZ = "UTC";
    const record = createSetRecord({
      movementId: "push-incline",
      branchId: "push",
      phase: 1,
      reps: 15,
      createdAt: "2026-03-01T23:30:00.000Z",
    });
    const storedDay = record.localDay;
    assert.equal(storedDay, "2026-03-01");
    assert.equal(isValidLocalDay(storedDay), true);

    process.env.TZ = "Pacific/Kiritimati";
    assert.equal(record.localDay, storedDay);
    assert.equal(record.createdAt, "2026-03-01T23:30:00.000Z");
    assert.equal(localDay(new Date(record.createdAt)), "2026-03-02");

    // Explicit stored day wins over the timestamp's current-zone rendering.
    const frozen = createSetRecord({
      movementId: "push-incline",
      branchId: "push",
      phase: 1,
      reps: 15,
      createdAt: "2026-03-01T23:30:00.000Z",
      localDay: "2026-03-01",
    });
    assert.equal(frozen.localDay, "2026-03-01");
  } finally {
    if (originalTz === undefined) delete process.env.TZ;
    else process.env.TZ = originalTz;
  }
});

test("schema v8 run records preserve target benchmark shape", () => {
  const record = sampleSet();
  assert.equal(record.movementId, getBenchmark("push", 1).id);
  assert.equal(validateRecord("set", { ...record, createdAt: "yesterday" }), false);
  assert.equal(validateRecord("run", { ...record }), false);
});
