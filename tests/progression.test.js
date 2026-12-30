import test from "node:test";
import assert from "node:assert/strict";

import { BRANCHES, getBenchmark } from "../data/branches.js";
import {
  PROGRESSION_RULES,
  proofDays,
  isPhaseCleared,
  highestCleared,
  effectiveFocus,
  phaseState,
  focusFlags,
} from "../lib/progression.js";
import {
  createFocusEvent,
  createResetEvent,
  createSetRecord,
  restoreRecord,
  softDeleteRecord,
  visibleRecords,
} from "../lib/records.js";

let sequence = 0;

function nextId(prefix) {
  sequence += 1;
  return `${prefix}-${sequence}`;
}

function setOn(branchId, phase, localDay, overrides = {}) {
  const benchmark = getBenchmark(branchId, phase);
  assert.ok(benchmark, `fixture needs a benchmark for ${branchId} phase ${phase}`);
  const hold = benchmark.mode === "hold";
  return createSetRecord({
    id: nextId("set"),
    movementId: benchmark.id,
    branchId,
    phase,
    reps: hold ? null : benchmark.target,
    holdSeconds: hold ? benchmark.target : null,
    side: benchmark.perSide ? "left" : null,
    localDay,
    createdAt: `${localDay}T12:00:00.000Z`,
    ...overrides,
  });
}

function bothSides(branchId, phase, localDay, overrides = {}) {
  return [
    setOn(branchId, phase, localDay, { ...overrides, side: "left" }),
    setOn(branchId, phase, localDay, { ...overrides, side: "right" }),
  ];
}

function focusOn(branchId, phase, source, date = "2026-01-01T09:00:00.000Z") {
  return createFocusEvent({
    id: nextId("focus"),
    branchId,
    phase,
    source,
    createdAt: date,
    localDay: date.slice(0, 10),
  });
}

test("rules require two distinct local proof days", () => {
  assert.equal(PROGRESSION_RULES.clearDaysRequired, 2);
});

test("1. no sets: focus starts at phase 1 and nothing is cleared", () => {
  assert.equal(highestCleared([], "push"), 0);
  assert.equal(isPhaseCleared([], "push", 1), false);
  const focus = effectiveFocus([], [], "push");
  assert.equal(focus.phase, 1);
  assert.equal(focus.source, "default");
  assert.deepEqual(focusFlags([], [], "push"), {
    retraining: false,
    focusAboveCleared: false,
  });
});

test("2. one benchmark day is not cleared; two different days are", () => {
  const one = [setOn("push", 1, "2026-03-01")];
  assert.deepEqual(proofDays(one, "push", 1), ["2026-03-01"]);
  assert.equal(isPhaseCleared(one, "push", 1), false);
  assert.equal(highestCleared(one, "push"), 0);

  const two = [...one, setOn("push", 1, "2026-03-02")];
  assert.deepEqual(proofDays(two, "push", 1), ["2026-03-01", "2026-03-02"]);
  assert.equal(isPhaseCleared(two, "push", 1), true);
  assert.equal(highestCleared(two, "push"), 1);
});

test("3. two qualifying sets on the same day count as one proof day", () => {
  const sameDay = [
    setOn("push", 1, "2026-03-01"),
    setOn("push", 1, "2026-03-01"),
    setOn("push", 1, "2026-03-01", { reps: 18 }),
  ];
  assert.deepEqual(proofDays(sameDay, "push", 1), ["2026-03-01"]);
  assert.equal(isPhaseCleared(sameDay, "push", 1), false);
});

test("4. holds use holdSeconds; reps-only records do not count as hold proof", () => {
  const repsOnly = [
    setOn("pull", 1, "2026-03-01", { holdSeconds: null, reps: 30 }),
    setOn("pull", 1, "2026-03-02", { holdSeconds: null, reps: 30 }),
  ];
  assert.deepEqual(proofDays(repsOnly, "pull", 1), []);
  assert.equal(highestCleared(repsOnly, "pull"), 0);

  const short = [
    setOn("pull", 1, "2026-03-01", { holdSeconds: 29 }),
    setOn("pull", 1, "2026-03-02", { holdSeconds: 29 }),
  ];
  assert.equal(highestCleared(short, "pull"), 0);

  const held = [
    setOn("pull", 1, "2026-03-01", { holdSeconds: 30 }),
    setOn("pull", 1, "2026-03-02", { holdSeconds: 35 }),
  ];
  assert.equal(highestCleared(held, "pull"), 1);
});

test("5. unilateral benchmarks need left and right on the same local day", () => {
  assert.equal(getBenchmark("push", 4).perSide, true);
  const leftOnly = [
    setOn("push", 4, "2026-03-01", { side: "left" }),
    setOn("push", 4, "2026-03-02", { side: "left" }),
  ];
  assert.deepEqual(proofDays(leftOnly, "push", 4), []);

  const splitDays = [
    setOn("push", 4, "2026-03-01", { side: "left" }),
    setOn("push", 4, "2026-03-02", { side: "right" }),
    setOn("push", 4, "2026-03-03", { side: "left" }),
    setOn("push", 4, "2026-03-04", { side: "right" }),
  ];
  assert.deepEqual(proofDays(splitDays, "push", 4), []);
  assert.equal(highestCleared(splitDays, "push"), 0);

  const oneCompleteDay = bothSides("push", 4, "2026-03-05");
  assert.deepEqual(proofDays(oneCompleteDay, "push", 4), ["2026-03-05"]);
  assert.equal(highestCleared(oneCompleteDay, "push"), 0);

  const twoCompleteDays = [
    ...oneCompleteDay,
    ...bothSides("push", 4, "2026-03-06"),
  ];
  assert.deepEqual(proofDays(twoCompleteDays, "push", 4), [
    "2026-03-05",
    "2026-03-06",
  ]);
  assert.equal(highestCleared(twoCompleteDays, "push"), 4);
});

test("6. a legacy per-side set with no side never counts", () => {
  const legacy = [
    setOn("legs", 2, "2026-03-01", { side: null }),
    setOn("legs", 2, "2026-03-02", { side: null }),
    setOn("legs", 2, "2026-03-03", { side: null, reps: 20 }),
  ];
  assert.deepEqual(proofDays(legacy, "legs", 2), []);
  assert.equal(isPhaseCleared(legacy, "legs", 2), false);

  const withMissingSide = legacy.map((record) => {
    const copy = { ...record };
    delete copy.side;
    return copy;
  });
  assert.equal(highestCleared(withMissingSide, "legs"), 0);
});

test("7. a single high-phase set cannot clear that phase or phases below it", () => {
  const single = [setOn("push", 3, "2026-03-01")];
  assert.equal(highestCleared(single, "push"), 0);
  for (let phase = 1; phase <= 5; phase += 1) {
    assert.equal(isPhaseCleared(single, "push", phase), false);
  }
  assert.equal(phaseState(single, [], "push", 1).state, "focus");
  assert.equal(phaseState(single, [], "push", 3).state, "ahead");

  // Even proof at a high phase is earned for that phase only; own-cleared is
  // not invented for lower phases the athlete never proved.
  const highProof = [
    ...bothSides("push", 6, "2026-03-01"),
    ...bothSides("push", 6, "2026-03-02"),
  ];
  assert.equal(highestCleared(highProof, "push"), 6);
  for (let phase = 1; phase <= 5; phase += 1) {
    assert.equal(isPhaseCleared(highProof, "push", phase), false);
  }
  // Lifetime clearing counts lower phases, but focus still begins at phase 1
  // and is tagged as retraining until new proof advances it.
  assert.deepEqual(phaseState(highProof, [], "push", 1), {
    state: "focus",
    retraining: true,
  });
  assert.deepEqual(phaseState(highProof, [], "push", 5), {
    state: "cleared",
    retraining: true,
  });
});

test("8. two proof days at phase 3 with nothing below gives highestCleared 3", () => {
  const sets = [
    setOn("push", 3, "2026-03-01"),
    setOn("push", 3, "2026-03-02"),
  ];
  assert.equal(highestCleared(sets, "push"), 3);
  assert.equal(isPhaseCleared(sets, "push", 1), false);
  assert.equal(isPhaseCleared(sets, "push", 2), false);
  assert.equal(isPhaseCleared(sets, "push", 3), true);
});

test("9. focus auto-advances only when the current focus phase is proven", () => {
  const phaseOne = [
    setOn("push", 1, "2026-03-01"),
    setOn("push", 1, "2026-03-02"),
  ];
  assert.equal(effectiveFocus(phaseOne, [], "push").phase, 2);

  const event = focusOn("push", 1, "athlete", "2026-02-01T00:00:00.000Z");
  const focus = effectiveFocus(phaseOne, [event], "push");
  assert.equal(focus.phase, 2);
  assert.equal(focus.since, event.createdAt);

  // A two-day phase 3 proof does not skip the unproven focus phase 1.
  const highOnly = [
    setOn("push", 3, "2026-03-01"),
    setOn("push", 3, "2026-03-02"),
  ];
  assert.equal(effectiveFocus(highOnly, [], "push").phase, 1);
});

test("10. focus stays at 6 after phase 6 is cleared", () => {
  const event = focusOn("push", 6, "athlete", "2026-02-01T00:00:00.000Z");
  const sets = [
    ...bothSides("push", 6, "2026-03-01", {
      createdAt: "2026-03-01T12:00:00.000Z",
    }),
    ...bothSides("push", 6, "2026-03-02", {
      createdAt: "2026-03-02T12:00:00.000Z",
    }),
  ];
  assert.equal(highestCleared(sets, "push"), 6);
  assert.equal(effectiveFocus(sets, [event], "push").phase, 6);
});

test("11. retraining requires new proof for each phase since the focus event", () => {
  const old = [
    ...bothSides("push", 4, "2026-01-10"),
    ...bothSides("push", 4, "2026-01-11"),
    setOn("push", 2, "2026-01-12"),
    setOn("push", 2, "2026-01-13"),
  ];
  assert.equal(highestCleared(old, "push"), 4);

  const retrain = focusOn("push", 2, "athlete", "2026-02-01T00:00:00.000Z");
  const atStart = effectiveFocus(old, [retrain], "push");
  assert.equal(atStart.phase, 2);
  assert.equal(atStart.source, "athlete");
  assert.equal(focusFlags(old, [retrain], "push").retraining, true);
  assert.deepEqual(phaseState(old, [retrain], "push", 2), {
    state: "focus",
    retraining: true,
  });
  assert.deepEqual(phaseState(old, [retrain], "push", 3), {
    state: "cleared",
    retraining: true,
  });
  assert.deepEqual(phaseState(old, [retrain], "push", 5), {
    state: "ahead",
    retraining: true,
  });

  const oneNewDay = [
    ...old,
    setOn("push", 2, "2026-02-02", {
      createdAt: "2026-02-02T12:00:00.000Z",
    }),
  ];
  assert.equal(effectiveFocus(oneNewDay, [retrain], "push").phase, 2);

  const twoNewDays = [
    ...oneNewDay,
    setOn("push", 2, "2026-02-03", {
      createdAt: "2026-02-03T12:00:00.000Z",
    }),
  ];
  assert.equal(effectiveFocus(twoNewDays, [retrain], "push").phase, 3);
  assert.equal(highestCleared(twoNewDays, "push"), 4);
  assert.equal(focusFlags(twoNewDays, [retrain], "push").retraining, true);
});

test("12. placement is honored; only athlete focus far above cleared raises the flag", () => {
  const coach = focusOn("push", 3, "coach");
  const coachFocus = effectiveFocus([], [coach], "push");
  assert.equal(coachFocus.phase, 3);
  assert.equal(coachFocus.source, "coach");
  assert.deepEqual(focusFlags([], [coach], "push"), {
    retraining: false,
    focusAboveCleared: false,
  });

  const placement = focusOn("pull", 4, "placement");
  assert.equal(effectiveFocus([], [placement], "pull").phase, 4);
  assert.equal(focusFlags([], [placement], "pull").focusAboveCleared, false);

  const athlete = focusOn("legs", 5, "athlete");
  assert.equal(effectiveFocus([], [athlete], "legs").phase, 5);
  assert.deepEqual(focusFlags([], [athlete], "legs"), {
    retraining: false,
    focusAboveCleared: true,
  });

  // Three is already more than one phase above nothing cleared.
  const athleteAtThree = focusOn("push", 3, "athlete");
  assert.equal(focusFlags([], [athleteAtThree], "push").focusAboveCleared, true);
});

test("13. soft-deleting a proof set drops the phase back below cleared", () => {
  const first = setOn("push", 1, "2026-03-01");
  const second = setOn("push", 1, "2026-03-02");
  const sets = [first, second];
  assert.equal(highestCleared(sets, "push"), 1);

  const afterDelete = softDeleteRecord(sets, first.id, "2026-03-03T00:00:00.000Z");
  assert.equal(afterDelete.length, sets.length);
  assert.equal(afterDelete[0].deletedAt, "2026-03-03T00:00:00.000Z");
  assert.equal(proofDays(afterDelete, "push", 1).length, 1);
  assert.equal(highestCleared(afterDelete, "push"), 0);
  assert.equal(effectiveFocus(afterDelete, [], "push").phase, 1);

  // Undo lifts the tombstone only: the same record proves the phase again and
  // the focus auto-advances without any extra set being written.
  const restored = restoreRecord(afterDelete, first.id);
  assert.equal(restored.length, sets.length);
  assert.equal(restored[0].deletedAt, null);
  assert.equal(proofDays(restored, "push", 1).length, 2);
  assert.equal(highestCleared(restored, "push"), 1);
  assert.equal(effectiveFocus(restored, [], "push").phase, 2);
});

test("14. a reset ignores earlier sets and later sets count again", () => {
  const early = [
    setOn("push", 1, "2026-01-10"),
    setOn("push", 1, "2026-01-11"),
  ];
  const reset = createResetEvent({
    id: nextId("reset"),
    createdAt: "2026-02-01T00:00:00.000Z",
    localDay: "2026-02-01",
  });
  assert.equal(highestCleared(early, "push", { resetEvents: [reset] }), 0);
  assert.equal(proofDays(early, "push", 1, { resetEvents: [reset] }).length, 0);

  const later = [
    setOn("push", 1, "2026-02-02", {
      createdAt: "2026-02-02T12:00:00.000Z",
    }),
    setOn("push", 1, "2026-02-03", {
      createdAt: "2026-02-03T12:00:00.000Z",
    }),
  ];
  const all = [...early, ...later];
  assert.equal(highestCleared(all, "push", { resetEvents: [reset] }), 1);

  const visible = visibleRecords({
    sets: all,
    resetEvents: [reset],
    focusEvents: [],
  });
  assert.equal(visible.sets.length, 2);
  assert.equal(highestCleared(visible.sets, "push", { resetAt: visible.resetAt }), 1);
  const focus = effectiveFocus(visible.sets, visible.focusEvents, "push", {
    resetAt: visible.resetAt,
  });
  assert.equal(focus.phase, 2);
  assert.equal(focus.since, reset.createdAt);

  // The archived records remain in the original array.
  assert.equal(all.length, 4);
});

test("15. benchmark targets come from data/branches.js and change the result", () => {
  const benchmark = getBenchmark("push", 1);
  const originalTarget = benchmark.target;
  const sets = [
    setOn("push", 1, "2026-03-01", { reps: originalTarget }),
    setOn("push", 1, "2026-03-02", { reps: originalTarget }),
  ];
  try {
    assert.equal(isPhaseCleared(sets, "push", 1), true);
    benchmark.target = originalTarget + 5;
    assert.equal(isPhaseCleared(sets, "push", 1), false);
    assert.equal(highestCleared(sets, "push"), 0);
    // A fixture value above the new target proves the engine reads live data.
    const raised = [
      setOn("push", 1, "2026-03-01", { reps: originalTarget + 5 }),
      setOn("push", 1, "2026-03-02", { reps: originalTarget + 5 }),
    ];
    assert.equal(isPhaseCleared(raised, "push", 1), true);
  } finally {
    benchmark.target = originalTarget;
  }
  assert.equal(BRANCHES.push.phases[0].movements[1].target, originalTarget);
});
