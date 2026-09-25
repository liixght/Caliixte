// Hardcoded data — no database yet. Sourced from coach-reviewed progression research.
// Push has had the most coach scrutiny; Pull/Legs/Core are solid starting points.
//
// Phase framework (locked): every branch has exactly 6 phases based on
// biomechanical progression (lever length, base of support, unilateral load).
// Phase 6 IS the branch's signature skill — it is not a separate node.
//
// Per-phase fields:
//   id      — permanent movement id. Sets are logged against THIS, never the
//             phase number, so renaming/reordering a phase never orphans history.
//   mode    — "reps" | "hold": which metric is primary for this movement.
//   target  — proficiency target in the primary metric (reps or seconds).
//             null until the coach sets it. Required for future gating.

export const PHASE_LABELS = {
  1: "Foundational",
  2: "Standard",
  3: "Strict",
  4: "Disadvantaged",
  5: "Leverage Shift",
  6: "Elite",
};

export const PHASE_DESCRIPTIONS = {
  1: "Joint and connective tissue preparation.",
  2: "Base strength and the fundamental movement pattern.",
  3: "Mechanical efficiency — narrower base or greater range of motion.",
  4: "Unilateral load introduced.",
  5: "Center of mass shifted to increase torque.",
  6: "Full extension. This phase IS the branch's signature skill.",
};

// Fixed display order everywhere (switcher tabs, constellation directions).
export const BRANCH_ORDER = ["push", "pull", "legs", "core"];

export const BRANCHES = {
  push: {
    id: "push",
    name: "Push",
    phases: [
      {
        id: "push-wall",
        phase: 1,
        name: "Wall push-up",
        mode: "reps",
        target: null,
      },
      {
        id: "push-incline",
        phase: 2,
        name: "Incline push-up / Knee push-up",
        mode: "reps",
        target: null,
      },
      {
        id: "push-standard",
        phase: 3,
        name: "Standard push-up (progressing to Wide-grip / Diamond)",
        mode: "reps",
        target: null,
      },
      {
        id: "push-decline",
        phase: 4,
        name: "Decline push-up",
        mode: "reps",
        target: null,
      },
      {
        id: "push-archer",
        phase: 5,
        name: "Archer push-up",
        mode: "reps",
        target: null,
      },
      {
        id: "push-one-arm",
        phase: 6,
        name: "One-arm push-up",
        mode: "reps",
        target: null,
      },
    ],
  },
  pull: {
    id: "pull",
    name: "Pull",
    phases: [
      {
        id: "pull-dead-hang",
        phase: 1,
        name: "Dead hang (20-30s)",
        mode: "hold",
        target: null,
      },
      {
        id: "pull-scapular",
        phase: 2,
        name: "Scapular pull-up",
        mode: "reps",
        target: null,
      },
      {
        id: "pull-inverted-row",
        phase: 3,
        name: "Inverted row",
        mode: "reps",
        target: null,
      },
      {
        id: "pull-negative",
        phase: 4,
        name: "Negative / band-assisted pull-up",
        mode: "reps",
        target: null,
      },
      {
        id: "pull-archer",
        phase: 5,
        name: "Archer pull-up",
        mode: "reps",
        target: null,
      },
      {
        id: "pull-full",
        phase: 6,
        name: "Weighted / full pull-up",
        mode: "reps",
        target: null,
      },
    ],
  },
  legs: {
    id: "legs",
    name: "Legs",
    phases: [
      {
        id: "legs-squat",
        phase: 1,
        name: "Bodyweight squat",
        mode: "reps",
        target: null,
      },
      {
        id: "legs-split",
        phase: 2,
        name: "Split squat",
        mode: "reps",
        target: null,
      },
      {
        id: "legs-bulgarian",
        phase: 3,
        name: "Bulgarian split squat",
        mode: "reps",
        target: null,
      },
      {
        id: "legs-box-pistol",
        phase: 4,
        name: "Box / assisted pistol squat",
        mode: "reps",
        target: null,
      },
      {
        id: "legs-elevated-pistol",
        phase: 5,
        name: "Elevated pistol squat",
        mode: "reps",
        target: null,
      },
      {
        id: "legs-pistol",
        phase: 6,
        name: "Full pistol squat",
        mode: "reps",
        target: null,
      },
    ],
  },
  core: {
    id: "core",
    name: "Core",
    phases: [
      {
        id: "core-forearm-plank",
        phase: 1,
        name: "Forearm plank (20-45s)",
        mode: "hold",
        target: null,
      },
      {
        id: "core-long-lever-plank",
        phase: 2,
        name: "Long/extended-lever plank",
        mode: "hold",
        target: null,
      },
      {
        id: "core-hollow-tuck",
        phase: 3,
        name: "Hollow body tuck hold",
        mode: "hold",
        target: null,
      },
      {
        id: "core-hollow-full",
        phase: 4,
        name: "Full hollow body hold",
        mode: "hold",
        target: null,
      },
      { id: "core-l-sit", phase: 5, name: "L-sit", mode: "hold", target: null },
      {
        id: "core-dragon-flag",
        phase: 6,
        name: "Dragon flag",
        mode: "reps",
        target: null,
      },
    ],
  },
};

export function getPhase(branchId, phaseNumber) {
  return (
    BRANCHES[branchId]?.phases.find((p) => p.phase === phaseNumber) ?? null
  );
}

// Convenience: the "requires" line for a phase within a branch.
export function getRequirement(branch, phaseNumber) {
  if (phaseNumber <= 1) return null;
  return branch.phases.find((p) => p.phase === phaseNumber - 1) ?? null;
}
