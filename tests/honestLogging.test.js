import test from "node:test";
import assert from "node:assert/strict";

import {
  initialRepEntry,
  isCompletedRepCount,
  lastLoggedRepCount,
  needsRepConfirmation,
  REP_COUNT_CONFIRM_MULTIPLIER,
} from "../lib/repEntry.js";

test("only positive whole rep counts are accepted for logging", () => {
  for (const value of [1, 8, 15, "12"]) {
    assert.equal(isCompletedRepCount(value), true, `${value} should be valid`);
  }
  for (const value of ["", "  ", null, undefined, 0, -1, 1.5, "abc", Infinity, NaN]) {
    assert.equal(isCompletedRepCount(value), false, `${value} should be rejected`);
  }
  assert.equal(isCompletedRepCount(Number.MAX_SAFE_INTEGER + 1), false);
});

test("prefilling uses the newest actual count for that movement only", () => {
  const sets = [
    { movementId: "push-incline", reps: 9, loggedAt: "2026-12-01T10:00:00.000Z" },
    { movementId: "push-standard", reps: 20, loggedAt: "2026-12-02T10:00:00.000Z" },
    { movementId: "push-incline", reps: 11, loggedAt: "2026-12-03T10:00:00.000Z" },
    { movementId: "push-incline", reps: null, holdSeconds: 30, loggedAt: "2026-12-04T10:00:00.000Z" },
  ];
  assert.equal(lastLoggedRepCount(sets, "push-incline"), 11);
  assert.equal(lastLoggedRepCount(sets, "push-scapular"), null);
  assert.equal(lastLoggedRepCount(null, "push-incline"), null);
  assert.equal(lastLoggedRepCount([{ movementId: "push-incline", reps: 0 }], "push-incline"), null);
});

test("benchmarks never prefill the target, while variations and history do", () => {
  assert.equal(initialRepEntry({ lastLoggedReps: null, benchmark: true, target: 15 }), "");
  assert.equal(initialRepEntry({ lastLoggedReps: 11, benchmark: true, target: 15 }), "11");
  assert.equal(initialRepEntry({ lastLoggedReps: null, benchmark: false, target: 12 }), "12");
  assert.equal(initialRepEntry({ lastLoggedReps: 9, benchmark: false, target: 12 }), "9");
  assert.equal(initialRepEntry({ lastLoggedReps: 0, benchmark: false, target: 12 }), "12");
  assert.equal(initialRepEntry({ lastLoggedReps: null, benchmark: false, target: null }), "");
});

test("counts above three times the target need explicit confirmation", () => {
  assert.equal(REP_COUNT_CONFIRM_MULTIPLIER, 3);
  assert.equal(needsRepConfirmation(15, 15), false);
  assert.equal(needsRepConfirmation(45, 15), false);
  assert.equal(needsRepConfirmation(46, 15), true);
  assert.equal(needsRepConfirmation(150, 15), true);
  assert.equal(needsRepConfirmation(3, 1), false);
  assert.equal(needsRepConfirmation(4, 1), true);
  assert.equal(needsRepConfirmation(null, 15), false);
  assert.equal(needsRepConfirmation(12, null), false);
});
