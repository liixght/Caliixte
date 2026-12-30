import { asArray, reportDataIssue } from "../lib/dataWarnings.js";

// Hardcoded data — no database yet. Coach-reviewed (see docs/movements-draft.md history).
//
// Phase framework (locked): every branch has exactly 6 phases based on
// biomechanical progression (lever length, base of support, unilateral load).
//
// A PHASE is a strength tier containing several MOVEMENTS. Exactly one movement
// per phase is the `benchmark`: it names the phase on the home ladder and gives
// a proficiency reference. Phases are currently not gated; every phase is open.
// The rest are variations — logged and visible, but they do not gate.
//
// Phase 6's benchmark IS the branch's signature skill (locked) — not a separate node.
//
// Movement fields:
//   id             permanent. Sets are logged against THIS, never phase number.
//   name           display name
//   mode           "reps" | "hold"  — primary metric (reps or seconds)
//   target         proficiency target in the primary metric (single set)
//   perSide        true if the target is per side (unilateral)
//   benchmark      true for exactly one movement per phase
//   cue            short coaching note shown in the sheet
//   loadPercentBW  for weighted movements: added load as % of bodyweight

export const PHASE_LABELS = {
  1: "Foundational",
  2: "Standard",
  3: "Strict",
  4: "Unilateral",
  5: "Leverage Shift",
  6: "Elite",
};

export const PHASE_DESCRIPTIONS = {
  1: "Joint and connective tissue preparation.",
  2: "Base strength and the fundamental movement pattern.",
  3: "Mechanical efficiency — narrower base or greater range of motion.",
  4: "Unilateral load introduced.",
  5: "Center of mass shifted to increase torque.",
  6: "Full extension. This phase's benchmark is the signature skill for this strength area.",
};

// Fixed display order for the branch switcher and phase ladder.
export const BRANCH_ORDER = ["push", "pull", "legs", "core"];

const m = (id, name, mode, target, extra = {}) => ({
  id,
  name,
  mode,
  target,
  perSide: false,
  benchmark: false,
  cue: null,
  media: { videoUrl: null, posterUrl: null, imageUrl: null },
  ...extra,
});
const B = { benchmark: true };
const S = { perSide: true };

export const BRANCHES = {
  push: {
    id: "push",
    name: "Push",
    phases: [
      {
        phase: 1,
        movements: [
          m("push-wall", "Wall push-up", "reps", 20),
          m("push-incline", "High incline Push-up", "reps", 15, {
            ...B,
            cue: "Hands on table/bench height.",
          }),
          m("push-knee", "Knee push-up", "reps", 12),
          m("push-scapular", "Scapular push-up", "reps", 12, {
            cue: "Protraction/retraction in plank — shoulder prep.",
          }),
        ],
      },
      {
        phase: 2,
        movements: [
          m("push-standard", "Standard push-up", "reps", 12, B),
          m("push-low-incline", "Low incline push-up", "reps", 15, {
            cue: "Hands on step height.",
          }),
          m("push-wide", "Wide-grip push-up", "reps", 12),
          m("push-negative", "Negative push-up", "reps", 8, {
            cue: "Slow 3–5s lowering.",
          }),
        ],
      },
      {
        phase: 3,
        movements: [
          m("push-diamond", "Diamond push-up", "reps", 12, {
            cue: "Narrow base.",
          }),
          m("push-close", "Close-grip push-up", "reps", 12, {
            cue: "Hands under shoulders, elbows tucked.",
          }),
          m("push-decline", "Decline push-up", "reps", 12, {
            cue: "Feet elevated.",
          }),
          m("push-deep", "Deep push-up", "reps", 12, {
            cue: "Hands on blocks/parallettes/chairs — greater range of motion.",
          }),
          m("push-pike", "Pike push-up", "reps", 10, {
            ...B,
            cue: "Vertical pushing prep — feeds the future handstand.",
          }),
        ],
      },
      {
        phase: 4,
        movements: [
          m("push-archer", "Archer push-up", "reps", 6, { ...B, ...S }),
          m("push-uneven", "Uneven push-up", "reps", 8, {
            ...S,
            cue: "One hand on a block/ball.",
          }),
          m("push-typewriter", "Typewriter push-up", "reps", 6, {
            cue: "Side-to-side at the bottom.",
          }),
          m("push-assisted-one-arm", "Assisted one-arm push-up", "reps", 6, {
            ...S,
            cue: "Free hand on an elevated support.",
          }),
        ],
      },
      {
        phase: 5,
        movements: [
          m("push-pseudo-planche", "Pseudo-planche push-up", "reps", 8, {
            ...B,
            cue: "Hands at hips, lean forward.",
          }),
          m("push-incline-one-arm", "Incline one-arm push-up", "reps", 6, {
            ...S,
            cue: "Hand on bench, weight shifted over one arm.",
          }),
          m("push-one-arm-negative", "One-arm push-up negative", "reps", 5, {
            ...S,
            cue: "Eccentric only, 3–5s.",
          }),
        ],
      },
      {
        phase: 6,
        movements: [
          m("push-one-arm", "One-arm push-up", "reps", 5, { ...B, ...S }),
          m("push-staggered", "Staggered push-up", "reps", 8, { ...S}),
          m("push-decline-one-arm", "Decline one-arm push-up", "reps", 3, {
            ...S,
            cue: "Beyond the skill.",
          }),
        ],
      },
    ],
  },

  pull: {
    id: "pull",
    name: "Pull",
    phases: [
      {
        phase: 1,
        movements: [
          m("pull-dead-hang", "Dead hang", "hold", 30, B),
          m("pull-active-hang", "Active hang", "hold", 20, {
            cue: "Scapulae depressed.",
          }),
          m("pull-scapular", "Scapular pull-up", "reps", 10),
          m("pull-band-pull-apart", "Band pull-apart / Face pull", "reps", 30, {
            cue: "Upper-back prep.",
          }),
        ],
      },
      {
        phase: 2,
        movements: [
          m("pull-inverted-row", "Inverted row", "reps", 12),
          m("pull-feet-elevated-row", "Feet-elevated inverted row", "reps", 10),
          m("pull-chin-up", "Chin-up", "reps", 10, B),
          m("pull-band-assisted", "Band-assisted pull-up", "reps", 8),
          m("pull-negative", "Negative pull-up", "reps", 5, {
            cue: "5s lowering.",
          }),
        ],
      },
      {
        phase: 3,
        movements: [
          m("pull-full", "Pull-up", "reps", 8, {
            ...B,
            cue: "Full range of motion, dead-hang start.",
          }),
          m("pull-wide", "Wide-grip pull-up", "reps", 6),
          m("pull-commando", "Commando pull-up", "reps", 6, S),
        ],
      },
      {
        phase: 4,
        movements: [
          m("pull-archer", "Archer pull-up", "reps", 5, { ...B, ...S }),
          m("pull-typewriter", "Typewriter pull-up", "reps", 5),
          m("pull-band-one-arm", "Band-assisted one-arm pull-up", "reps", 5, S),
        ],
      },
      {
        phase: 5,
        movements: [
          m("pull-chest-to-bar", "Chest-to-bar pull-up", "reps", 5, {
            ...B,
            cue: "Explosive — direct muscle-up prep.",
          }),
          m("pull-l-sit", "L-sit pull-up", "reps", 6, {
            cue: "Centre of mass shifted forward.",
          }),
          m("pull-weighted-25", "Weighted pull-up", "reps", 5, {
            loadPercentBW: 25,
          }),
          m("pull-tuck-front-lever-row", "Tuck front-lever row", "reps", 6, {
            cue: "Feeds the future front lever.",
          }),
        ],
      },
      {
        phase: 6,
        movements: [
          // COACH TO CONFIRM: your draft said +25% here, identical to Phase 5.
          // Kept +50% so the tiers differ. Load is shown as % bodyweight; the
          // app will compute kg once bodyweight is captured in onboarding.
          m("pull-weighted-50", "Weighted pull-up", "reps", 3, {
            loadPercentBW: 50,
          }),
          m("pull-one-arm-negative", "One-arm pull-up negative", "reps", 3, S),
          m("pull-one-arm", "One-arm pull-up", "reps", 1, { ...B, ...S }),
        ],
      },
    ],
  },

  legs: {
    id: "legs",
    name: "Legs",
    phases: [
      {
        phase: 1,
        movements: [
          m("legs-squat", "Bodyweight squat", "reps", 20, B),
          m("legs-box-squat", "Box squat", "reps", 15, {
            cue: "Sit-to-stand control.",
          }),
          m("legs-glute-bridge", "Glute bridge", "reps", 15),
          m("legs-wall-sit", "Wall sit", "hold", 45),
        ],
      },
      {
        phase: 2,
        movements: [
          m("legs-split", "Split squat", "reps", 12, { ...B, ...S }),
          m("legs-reverse-lunge", "Reverse lunge", "reps", 12, S),
          m("legs-forward-lunge", "Forward lunge", "reps", 12, S),
          m("legs-step-up", "Step-up", "reps", 12, {
            ...S,
            cue: "Knee height.",
          }),
        ],
      },
      {
        phase: 3,
        movements: [
          m("legs-bulgarian", "Bulgarian split squat", "reps", 10, {
            ...B,
            ...S,
            cue: "Rear foot elevated.",
          }),
          m("legs-deep-paused-squat", "Deep paused squat", "reps", 12, {
            cue: "Full range of motion, 2s pause.",
          }),
          m("legs-cossack", "Cossack squat", "reps", 8, {
            ...S,
            cue: "Lateral — greater range of motion.",
          }),
          m("legs-walking-lunge", "Walking lunge", "reps", 20, {
            cue: "Total steps.",
          }),
        ],
      },
      {
        phase: 4,
        movements: [
          m("legs-box-pistol", "Box pistol squat", "reps", 8, {
            ...B,
            ...S,
            cue: "Sit to box, stand on one leg.",
          }),
          m("legs-assisted-pistol", "Assisted pistol squat", "reps", 8, {
            ...S,
            cue: "Holding a pole/door frame.",
          }),
          m("legs-beginner-shrimp", "Beginner shrimp squat", "reps", 8, {
            ...S,
            cue: "Rear foot held, touch knee.",
          }),
          m("legs-skater", "Skater squat", "reps", 8, S),
        ],
      },
      {
        phase: 5,
        movements: [
          m("legs-elevated-pistol", "Elevated pistol squat", "reps", 5, {
            ...B,
            ...S,
            cue: "Stand on a box, free leg hangs.",
          }),
          m("legs-pistol-negative", "Pistol squat negative", "reps", 5, {
            ...S,
            cue: "Eccentric only.",
          }),
          m("legs-assisted-sissy", "Assisted sissy squat", "reps", 8, {
            cue: "Centre of mass shifted back — knee/quad torque.",
          }),
          m("legs-full-shrimp", "Full shrimp squat", "reps", 5, S),
        ],
      },
      {
        phase: 6,
        movements: [
          m("legs-pistol", "Pistol squat", "reps", 5, S),
          m("legs-weighted-pistol", "Weighted pistol squat", "reps", 3, S),
          m("legs-dragon-pistol", "Dragon pistol squat", "reps", 3, {
            ...B,
            ...S,
          }),
        ],
      },
    ],
  },

  core: {
    id: "core",
    name: "Core",
    phases: [
      {
        phase: 1,
        movements: [
          m("core-forearm-plank", "Forearm plank", "hold", 45, B),
          m("core-side-plank", "Side plank", "hold", 30, S),
          m("core-abs-flex", "Abs flexes", "hold", 30, {
            cue: "Focus on breathing and engage your abs consistently, flexing harder and harder until the time elapses.",
          }),
        ],
      },
      {
        phase: 2,
        movements: [
          m("core-long-lever-plank", "Long-lever plank", "hold", 30, {
            ...B,
            cue: "Hands forward of shoulders.",
          }),
          m("core-straight-arm-plank", "Straight-arm plank", "hold", 45),
          m("core-reverse-crunch", "Reverse crunch", "reps", 15),
          m("core-hanging-knee-raise", "Hanging knee raise", "reps", 10),
        ],
      },
      {
        phase: 3,
        movements: [
          m("core-hollow-tuck", "Hollow body tuck hold", "hold", 30, B),
          m("core-tuck-hollow-rocks", "Tuck hollow rocks", "reps", 15),
          m("core-lying-leg-raise", "Lying leg raise", "reps", 12),
          m(
            "core-hanging-bent-knee-raise",
            "Hanging bent-knee leg raise",
            "reps",
            10,
          ),
        ],
      },
      {
        phase: 4,
        movements: [
          m("core-hollow-full", "Full hollow body hold", "hold", 45, B),
          m("core-shoulder-taps", "Plank shoulder taps", "reps", 20, {
            cue: "Anti-rotation, single-arm support.",
          }),
          m("core-copenhagen-plank", "Copenhagen plank", "hold", 20, S),
          m(
            "core-hanging-straight-leg-raise",
            "Hanging straight-leg raise",
            "reps",
            8,
          ),
        ],
      },
      {
        phase: 5,
        movements: [
          m("core-l-sit", "L-sit", "hold", 15, B),
          m("core-tuck-l-sit", "Tuck L-sit", "hold", 20),
          m("core-toes-to-bar", "Toes-to-bar", "reps", 8),
          m("core-tuck-dragon-flag", "Tuck dragon flag", "reps", 6),
        ],
      },
      {
        phase: 6,
        movements: [
          m("core-dragon-flag", "Dragon flag", "reps", 5, B),
          m("core-dragon-flag-negative", "Dragon flag negative", "reps", 5, {
            cue: "5s lowering.",
          }),
          m("core-v-sit", "V-sit", "hold", 10, {
            cue: "Beyond the skill — requires flexibility.",
          }),
        ],
      },
    ],
  },
};

// ---- Lookups -------------------------------------------------------------

// movementId -> { branchId, phase, movement }
// Data is the coach's source of truth, so this index must never throw: a bad
// edit should degrade one lookup, not blank the whole app. Problems are logged
// once and skipped.
const MOVEMENT_INDEX = new Map();
for (const branch of Object.values(BRANCHES)) {
  for (const ph of asArray(branch?.phases)) {
    const movements = asArray(ph?.movements);
    const benchmarks = movements.filter((mv) => mv?.benchmark).length;
    if (benchmarks !== 1) {
      reportDataIssue(
        "branches",
        `${branch?.name ?? branch?.id ?? "Unknown branch"} phase ${ph?.phase} has ${benchmarks} benchmarks; expected 1.`,
      );
    }
    for (const mv of movements) {
      if (!mv?.id) {
        reportDataIssue(
          "branches",
          `Movement without an id in ${branch?.id ?? "unknown branch"} phase ${ph?.phase}.`,
        );
        continue;
      }
      if (MOVEMENT_INDEX.has(mv.id)) {
        reportDataIssue(
          "branches",
          `Duplicate movement id "${mv.id}"; keeping the first.`,
        );
        continue;
      }
      MOVEMENT_INDEX.set(mv.id, {
        branchId: branch.id,
        phase: ph.phase,
        movement: mv,
      });
    }
  }
}

export function getPhase(branchId, phaseNumber) {
  return (
    BRANCHES[branchId]?.phases?.find((p) => p?.phase === phaseNumber) ?? null
  );
}

export function getBenchmark(branchId, phaseNumber) {
  return (
    getPhase(branchId, phaseNumber)?.movements?.find((mv) => mv?.benchmark) ??
    null
  );
}

export function getMovement(movementId) {
  return MOVEMENT_INDEX.get(movementId) ?? null;
}

// The branch's signature skill is Phase 6's benchmark.
export function getSkill(branchId) {
  return getBenchmark(branchId, 6);
}

// The "requires" line: the previous phase's benchmark.
export function getRequirement(branchId, phaseNumber) {
  if (phaseNumber <= 1) return null;
  return getBenchmark(branchId, phaseNumber - 1);
}

export function formatTarget(movement) {
  if (!movement || movement.target == null) return "target not set";
  const unit =
    movement.mode === "hold" ? "s" : movement.target === 1 ? " rep" : " reps";
  return `${movement.target}${unit}${movement.perSide ? " / side" : ""}`;
}
