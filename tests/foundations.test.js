import test from "node:test";
import assert from "node:assert/strict";

import { BRANCHES, BRANCH_ORDER, getBenchmark, getMovement } from "../data/branches.js";
import { SKILL_PATHS, SKILL_STEPS } from "../data/skills.js";
import { DEFAULT_TRAINING_SPLIT, getScheduleForDate } from "../data/trainingSplit.js";
import { getWorkoutForPhase } from "../data/workoutPrograms.js";
import { GOAL_PRESETS, getGoalLabel } from "../data/goals.js";
import { createId } from "../lib/id.js";
import { asArray } from "../lib/dataWarnings.js";
import {
  dayStreak,
  formatSetMetric,
  sessionDayCount,
} from "../lib/progress.js";
import { effectiveFocus } from "../lib/progression.js";
import { createSafeStorage, getStorageIssue } from "../lib/storage.js";
import {
  countdownCueSeconds,
  intervalAt,
  workoutTimeline,
  workoutTimelineDuration,
} from "../lib/fitnessTimeline.js";
import {
  STALE_FITNESS_SESSION_MS,
  fitnessSessionAgeMs,
  isStaleFitnessSession,
} from "../lib/sessionStatus.js";

test("pure data and helper modules load cleanly in Node", () => {
  assert.deepEqual(BRANCH_ORDER, ["push", "pull", "legs", "core"]);
  for (const branchId of BRANCH_ORDER) {
    assert.equal(BRANCHES[branchId].phases.length, 6);
    for (let phase = 1; phase <= 6; phase += 1) {
      assert.ok(getBenchmark(branchId, phase), `Missing benchmark for ${branchId} phase ${phase}`);
      assert.ok(
        getWorkoutForPhase(branchId, phase).length > 0,
        `Empty workout for ${branchId} phase ${phase}`,
      );
    }
  }
  assert.ok(getMovement("push-incline"));
  assert.ok(SKILL_PATHS.length > 0);
  assert.ok(Object.keys(SKILL_STEPS).length > 0);
  assert.equal(asArray(null).length, 0);
  assert.ok(createId("set").startsWith("set-"));
  assert.equal(getGoalLabel({ presetId: GOAL_PRESETS[0].id, text: "" }), GOAL_PRESETS[0].label);
  assert.equal(effectiveFocus([], [], "push").phase, 1);
  assert.equal(formatSetMetric({ reps: 10 }, "reps"), "10 reps");
  assert.equal(
    getScheduleForDate(DEFAULT_TRAINING_SPLIT, new Date("2026-12-14T12:00:00Z")).dayId,
    "monday",
  );
});

test("profile activity counts strength, skill, and fitness days together", () => {
  const strength = [{
    id: "set-1",
    deletedAt: null,
    localDay: "2026-12-21",
  }];
  const skill = [{
    id: "skill-1",
    deletedAt: null,
    localDay: "2026-12-22",
  }];
  const fitness = [{
    id: "run-1",
    deletedAt: null,
    localDay: "2026-12-23",
  }];

  assert.equal(sessionDayCount(strength), 1);
  assert.equal(sessionDayCount(strength, skill, fitness), 3);
  assert.equal(
    sessionDayCount(
      [...strength, { id: "set-2", deletedAt: "2026-12-21T00:00:00Z", localDay: "2026-12-21" }],
      skill,
      fitness,
    ),
    3,
  );

  const ref = new Date("2026-12-23T12:00:00Z");
  assert.equal(dayStreak(strength, ref), 0);
  assert.equal(
    dayStreak(
      { sets: strength, skillSets: skill, runs: fitness, workouts: [] },
      ref,
    ),
    3,
  );
});

test("streak skips rest days and breaks on missed scheduled training days", () => {
  const ref = new Date("2026-12-24T12:00:00Z");
  const split = {
    monday: ["push"],
    tuesday: ["core"],
    wednesday: [],
    thursday: ["pull"],
    friday: ["legs"],
    saturday: [],
    sunday: [],
  };
  const schedule = (date) => {
    const dayId = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"][date.getDay()];
    const branchIds = Array.isArray(split[dayId]) ? split[dayId] : [];
    return { isRestDay: branchIds.length === 0, branchIds };
  };

  const monTue = [
    { id: "mon", deletedAt: null, localDay: "2026-12-21" },
    { id: "tue", deletedAt: null, localDay: "2026-12-22" },
  ];

  assert.equal(dayStreak(monTue, ref, [], [], [], schedule), 2);

  const missedThursday = [
    { id: "mon", deletedAt: null, localDay: "2026-12-21" },
    { id: "tue", deletedAt: null, localDay: "2026-12-22" },
  ];
  // Thursday has ended and was scheduled. It has no activity, so the
  // streak stops there and does not include Monday/Tuesday in the current streak.
  assert.equal(dayStreak(missedThursday, new Date("2026-12-26T12:00:00Z"), [], [], [], schedule), 0);

  const openToday = [
    { id: "mon", deletedAt: null, localDay: "2026-12-21" },
    { id: "tue", deletedAt: null, localDay: "2026-12-22" },
  ];
  assert.equal(dayStreak(openToday, new Date("2026-12-23T12:00:00Z"), [], [], [], schedule), 2);
});

test("fitness timeline covers first interval, exact boundaries, rounds, and no trailing rest", () => {
  const workout = {
    format: { workSeconds: 20, restSeconds: 10, rounds: 2 },
    exercises: [{ name: "A" }, { name: "B" }],
  };
  const timeline = workoutTimeline(workout);

  assert.equal(timeline.length, 7);
  assert.deepEqual(
    timeline.map((interval) => `${interval.type}:${interval.durationSeconds}`),
    ["work:20", "rest:10", "work:20", "rest:10", "work:20", "rest:10", "work:20"],
  );

  assert.equal(workoutTimelineDuration(timeline), 110);

  assert.equal(intervalAt(timeline, 0).type, "work");
  assert.equal(intervalAt(timeline, 19).remainingSeconds, 1);
  assert.equal(intervalAt(timeline, 20).type, "rest");
  assert.equal(intervalAt(timeline, 30).type, "work");
  assert.equal(intervalAt(timeline, 50).type, "rest");
  assert.equal(intervalAt(timeline, 60).type, "work");
  assert.equal(intervalAt(timeline, 80).type, "rest");
  assert.equal(intervalAt(timeline, 90).type, "work");
  assert.equal(intervalAt(timeline, 100).type, "work");
  assert.equal(intervalAt(timeline, 110), null);
  assert.equal(intervalAt(timeline, 111), null);

  assert.equal(timeline.at(-1).round, 2);
  assert.equal(timeline.at(-1).rounds, 2);
  assert.equal(timeline.filter((interval) => interval.type === "rest").length, 3);
});

test("fitness timeline omits trailing rest and handles malformed workouts safely", () => {
  const oneRound = {
    format: { workSeconds: 30, restSeconds: 30, rounds: 1 },
    exercises: [{ name: "A" }, { name: "B" }],
  };
  const timeline = workoutTimeline(oneRound);

  assert.deepEqual(
    timeline.map((interval) => `${interval.type}:${interval.durationSeconds}`),
    ["work:30", "rest:30", "work:30"],
  );
  assert.equal(workoutTimelineDuration(timeline), 90);
  assert.equal(intervalAt(timeline, 60).type, "work");
  assert.equal(intervalAt(timeline, 89).remainingSeconds, 1);
  assert.equal(intervalAt(timeline, 90), null);

  assert.deepEqual(workoutTimeline(null), []);
  assert.deepEqual(workoutTimeline({ format: { workSeconds: 0, restSeconds: 10 }, exercises: [] }), []);
  assert.equal(workoutTimelineDuration(null), 0);
  assert.equal(countdownCueSeconds(3), 3);
  assert.equal(countdownCueSeconds(2.2), 3);
  assert.equal(countdownCueSeconds(1), 1);
  assert.equal(countdownCueSeconds(0.5), null);
  assert.equal(countdownCueSeconds(4), null);
  assert.equal(intervalAt(timeline, -1), null);
  assert.equal(intervalAt(timeline, Number.NaN), null);
});

test("stale fitness sessions require Finish or Discard at the 6-hour threshold", () => {
  const startedAt = "2026-12-26T12:00:00.000Z";
  const run = {
    id: "run-stale",
    activityType: "run",
    startedAt,
    elapsedMs: 1000,
    segmentStartedAt: null,
  };

  const before = Date.parse("2026-12-26T17:59:59.999Z");
  const exact = Date.parse("2026-12-26T18:00:00.000Z");

  assert.equal(fitnessSessionAgeMs(run, before), STALE_FITNESS_SESSION_MS - 1);
  assert.equal(isStaleFitnessSession(run, before), false);
  assert.equal(fitnessSessionAgeMs(run, exact), STALE_FITNESS_SESSION_MS);
  assert.equal(isStaleFitnessSession(run, exact), true);
  assert.equal(isStaleFitnessSession({ ...run, startedAt: "bad" }, exact), false);
  assert.equal(isStaleFitnessSession(null, exact), false);

  const pausedRun = { ...run, segmentStartedAt: null };
  assert.equal(isStaleFitnessSession(pausedRun, exact), true);
});

test("safeStorage falls back to memory when storage throws or has corrupt JSON", () => {
  const brokenBackend = {
    getItem() {
      throw new Error("SecurityError");
    },
    setItem() {
      const err = new Error("Quota exceeded");
      err.name = "QuotaExceededError";
      throw err;
    },
    removeItem() {
      throw new Error("SecurityError");
    },
  };

  const storage = createSafeStorage(brokenBackend);
  assert.equal(storage.getItem("k"), null);
  assert.equal(getStorageIssue(), "unavailable");

  storage.setItem("k", JSON.stringify({ ok: true }));
  assert.equal(getStorageIssue(), "quota");
  assert.equal(storage.getItem("k"), JSON.stringify({ ok: true }));
  assert.equal(getStorageIssue(), "unavailable");

  storage.removeItem("k");
  assert.equal(storage.getItem("k"), null);

  const corruptBackend = {
    getItem() {
      return "{bad json";
    },
    setItem() {},
    removeItem() {},
  };
  const corruptStorage = createSafeStorage(corruptBackend);
  assert.equal(corruptStorage.getItem("missing"), null);
  assert.equal(getStorageIssue(), "corrupt");
});
