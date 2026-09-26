const PLANCHE_SOURCE = {
  title: "Bodyweight Fitness — Planche progression",
  url: "https://bodyweight.fitness/movements/planche",
  note: "Starting reference; progression and readiness criteria are coach-curated.",
};

const BALANCE_SOURCE = {
  title: "Bodyweight Fitness — Frog Stand / Crow Pose progression",
  url: "https://bodyweight.fitness/movements/frog_stand_crow_pose",
  note: "Starting reference; Frog Stand and Crow Pose are grouped together there.",
};

const ELBOW_LEVER_SOURCE = {
  title: "Bodyweight Fitness — Elbow Lever progression",
  url: "https://bodyweight.fitness/movements/elbow_lever",
  note: "Starting reference; this is a separate goal path, not a planche prerequisite.",
};

export const SKILL_STEPS = {
  plank: {
    id: "plank",
    name: "Straight-arm plank",
    mode: "hold",
    cue: "Keep your elbows straight and shoulders active while you build a stable support hold.",
    linkedMovementIds: ["core-straight-arm-plank"],
  },
  "straddle-one-arm-plank": {
    id: "straddle-one-arm-plank",
    name: "Straddle one-arm plank",
    mode: "hold",
    cue: "A source-listed preparation step. Confirm the variation and readiness standard you want to coach before progressing.",
    linkedMovementIds: [],
  },
  "planche-lean": {
    id: "planche-lean",
    name: "Planche lean",
    mode: "hold",
    cue: "Lean forward over your hands with elbows straight. Increase the lean gradually and stop if you feel joint pain.",
    linkedMovementIds: [],
  },
  "frog-crow-stand": {
    id: "frog-crow-stand",
    name: "Frog / Crow stand",
    mode: "hold",
    cue: "Balance with your knees supported on your upper arms. Practice over a soft surface with room to step out.",
    linkedMovementIds: [],
  },
  "straight-arm-frog-crow": {
    id: "straight-arm-frog-crow",
    name: "Straight-arm Frog / Crow stand",
    mode: "hold",
    cue: "Keep your elbows locked and actively push the floor away while balancing.",
    linkedMovementIds: [],
  },
  "tuck-planche": {
    id: "tuck-planche",
    name: "Tuck planche",
    mode: "hold",
    cue: "Lift both feet while keeping your knees tucked and elbows straight.",
    linkedMovementIds: [],
  },
  "advanced-tuck-planche": {
    id: "advanced-tuck-planche",
    name: "Advanced tuck planche",
    mode: "hold",
    cue: "Open the tuck gradually while maintaining straight arms and active shoulder protraction.",
    linkedMovementIds: [],
  },
  "straddle-planche": {
    id: "straddle-planche",
    name: "Straddle planche",
    mode: "hold",
    cue: "Extend the legs into a straddle while keeping the body supported on straight arms.",
    linkedMovementIds: [],
  },
  "one-leg-planche": {
    id: "one-leg-planche",
    name: "One-leg planche",
    mode: "hold",
    cue: "Extend one leg at a time while keeping the hips level and shoulders active.",
    linkedMovementIds: [],
  },
  "full-planche": {
    id: "full-planche",
    name: "Full planche",
    mode: "hold",
    cue: "The full straight-body hold. Treat this as a long-term skill and progress conservatively.",
    linkedMovementIds: [],
  },
  "straddle-elbow-lever": {
    id: "straddle-elbow-lever",
    name: "Straddle elbow lever",
    mode: "hold",
    cue: "Find a stable balance point with your elbows supporting your torso; use a soft landing area.",
    linkedMovementIds: [],
  },
  "one-leg-elbow-lever": {
    id: "one-leg-elbow-lever",
    name: "One-leg elbow lever",
    mode: "hold",
    cue: "Extend one leg at a time while keeping your balance controlled.",
    linkedMovementIds: [],
  },
  "elbow-lever": {
    id: "elbow-lever",
    name: "Elbow lever",
    mode: "hold",
    cue: "Extend both legs into the lever while maintaining a stable balance point.",
    linkedMovementIds: [],
  },
};

export const SKILL_PATHS = [
  {
    id: "frog-crow",
    name: "Frog / Crow Stand",
    category: "Balance",
    difficulty: "Foundation",
    summary:
      "Build a first supported arm balance, then progress toward straight-arm control.",
    stepIds: [
      "plank",
      "straddle-one-arm-plank",
      "planche-lean",
      "frog-crow-stand",
      "straight-arm-frog-crow",
    ],
    source: BALANCE_SOURCE,
  },
  {
    id: "elbow-lever",
    name: "Elbow Lever",
    category: "Balance",
    difficulty: "Developing",
    summary:
      "A distinct bent-arm balance path. It is not a required step toward planche.",
    stepIds: [
      "plank",
      "straddle-one-arm-plank",
      "planche-lean",
      "frog-crow-stand",
      "straight-arm-frog-crow",
      "straddle-elbow-lever",
      "one-leg-elbow-lever",
      "elbow-lever",
    ],
    source: ELBOW_LEVER_SOURCE,
  },
  {
    id: "planche",
    name: "Planche",
    category: "Straight-arm strength",
    difficulty: "Advanced",
    summary:
      "A long-term straight-arm strength progression from leans to the full hold.",
    stepIds: [
      "plank",
      "straddle-one-arm-plank",
      "planche-lean",
      "frog-crow-stand",
      "straight-arm-frog-crow",
      "tuck-planche",
      "advanced-tuck-planche",
      "straddle-planche",
      "one-leg-planche",
      "full-planche",
    ],
    source: PLANCHE_SOURCE,
  },
];

export const SKILL_CATEGORIES = [
  "All skills",
  ...new Set(SKILL_PATHS.map((path) => path.category)),
];

for (const path of SKILL_PATHS) {
  for (const stepId of path.stepIds) {
    if (!SKILL_STEPS[stepId]) {
      throw new Error(`Unknown skill step ${stepId} in ${path.id}.`);
    }
  }
}
