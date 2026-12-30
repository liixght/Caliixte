import { BRANCH_ORDER, getMovement } from "./branches.js";
import { asArray, reportDataIssue } from "../lib/dataWarnings.js";

// Editable V1 prescription defaults. The movement catalog remains in branches.js;
// this file decides what appears in a guided session at each branch phase.
//
// References used for starting values:
// - Reddit BWF Recommended Routine: 3x5-8 strength progressions, 8-12 core reps,
//   10-30s static holds, 90s rest (up to 3 minutes), and roughly 1 rep in reserve.
//   Its full-body schedule is NOT copied; the coach's split is the product rule.
// - ACSM 2026 Position Stand: 2-3 sets are effective for strength; momentary
//   failure did not consistently improve outcomes. Coach preference is 2-3 sets
//   near failure, so the editable default below is 3 sets at about 1 RIR.
export const PRESCRIPTION_DEFAULTS = {
  sets: 3,
  minSets: 2,
  maxSets: 3,
  effort: "near-failure",
  repsInReserve: 1,
  restSeconds: 90,
  maxRestSeconds: 120,
  repRanges: {
    strength: { min: 10, max: 15 },
    core: { min: 10, max: 20 },
  },
  holdSeconds: { min: 30, max: 120 },
};

// Each phase uses a compact session assembled from movements already in the
// coach-reviewed branch catalog. Edit these IDs here to change the default
// session without changing workout UI.
export const WORKOUT_PROGRAMS = {
  push: {
    1: ["push-incline", "push-scapular"],
    2: ["push-standard", "push-negative"],
    3: ["push-pike", "push-deep"],
    4: ["push-archer", "push-uneven"],
    5: ["push-pseudo-planche", "push-one-arm-negative"],
    6: ["push-one-arm", "push-staggered"],
  },
  pull: {
    1: ["pull-dead-hang", "pull-scapular"],
    2: ["pull-chin-up", "pull-inverted-row"],
    3: ["pull-full", "pull-wide"],
    4: ["pull-archer", "pull-band-one-arm"],
    5: ["pull-chest-to-bar", "pull-tuck-front-lever-row"],
    6: ["pull-one-arm", "pull-one-arm-negative"],
  },
  legs: {
    1: ["legs-squat", "legs-glute-bridge"],
    2: ["legs-split", "legs-reverse-lunge"],
    3: ["legs-bulgarian", "legs-cossack"],
    4: ["legs-box-pistol", "legs-assisted-pistol"],
    5: ["legs-elevated-pistol", "legs-full-shrimp"],
    6: ["legs-dragon-pistol", "legs-weighted-pistol"],
  },
  core: {
    1: ["core-forearm-plank", "core-side-plank"],
    2: ["core-long-lever-plank", "core-hanging-knee-raise"],
    3: ["core-hollow-tuck", "core-lying-leg-raise"],
    4: ["core-hollow-full", "core-shoulder-taps"],
    5: ["core-tuck-l-sit", "core-l-sit"],
    6: ["core-dragon-flag", "core-dragon-flag-negative"],
  },
};

for (const branchId of BRANCH_ORDER) {
  for (const [phaseNumber, movementIds] of Object.entries(
    WORKOUT_PROGRAMS[branchId] ?? {},
  )) {
    for (const movementId of asArray(movementIds)) {
      const entry = getMovement(movementId);
      if (
        !entry ||
        entry.branchId !== branchId ||
        entry.phase !== Number(phaseNumber)
      ) {
        reportDataIssue(
          "workoutPrograms",
          `Invalid workout movement "${movementId}" in ${branchId} phase ${phaseNumber}; skipping.`,
        );
      }
    }
  }
}

export function getWorkoutForPhase(branchId, phaseNumber) {
  const movementIds = WORKOUT_PROGRAMS[branchId]?.[phaseNumber];
  return asArray(movementIds)
    .map((movementId) => getMovement(movementId)?.movement)
    .filter(Boolean);
}
