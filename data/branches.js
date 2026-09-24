// Hardcoded V1 data — no database. Sourced from coach-reviewed progression research.
// Push has had the most coach scrutiny; Pull/Legs/Core are solid starting points.
//
// Phase framework (locked): every branch has exactly 6 phases based on
// biomechanical progression (lever length, base of support, unilateral load).
// Phase 6 IS the branch's signature skill — it is not a separate node.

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

export const BRANCHES = {
  push: {
    id: "push",
    name: "Push",
    status: "active", // fully populated in V1
    phases: [
      { phase: 1, name: "Wall push-up" },
      { phase: 2, name: "Incline push-up / Knee push-up" },
      { phase: 3, name: "Standard push-up (progressing to Wide-grip / Diamond)" },
      { phase: 4, name: "Decline push-up" },
      { phase: 5, name: "Archer push-up" },
      { phase: 6, name: "One-arm push-up" },
    ],
  },
  pull: {
    id: "pull",
    name: "Pull",
    status: "placeholder", // renders as a greyed-out track in V1
    phases: [
      { phase: 1, name: "Dead hang (20-30s)" },
      { phase: 2, name: "Scapular pull-up" },
      { phase: 3, name: "Inverted row" },
      { phase: 4, name: "Negative / band-assisted pull-up" },
      { phase: 5, name: "Archer pull-up" },
      { phase: 6, name: "Weighted / full pull-up" },
    ],
  },
  legs: {
    id: "legs",
    name: "Legs",
    status: "placeholder",
    phases: [
      { phase: 1, name: "Bodyweight squat" },
      { phase: 2, name: "Split squat" },
      { phase: 3, name: "Bulgarian split squat" },
      { phase: 4, name: "Box / assisted pistol squat" },
      { phase: 5, name: "Elevated pistol squat" },
      { phase: 6, name: "Full pistol squat" },
    ],
  },
  core: {
    id: "core",
    name: "Core",
    status: "placeholder",
    phases: [
      { phase: 1, name: "Forearm plank (20-45s)" },
      { phase: 2, name: "Long/extended-lever plank" },
      { phase: 3, name: "Hollow body tuck hold" },
      { phase: 4, name: "Full hollow body hold" },
      { phase: 5, name: "L-sit" },
      { phase: 6, name: "Dragon flag" },
    ],
  },
};

// Convenience: the "requires" line for a phase within a branch.
export function getRequirement(branch, phaseNumber) {
  if (phaseNumber <= 1) return null;
  const prev = branch.phases.find((p) => p.phase === phaseNumber - 1);
  return prev ?? null;
}
