export const MUSCLE_LABELS = {
  chest: "Chest",
  deltoids: "Shoulders",
  triceps: "Triceps",
  trapezius: "Traps",
  "upper-back": "Upper back",
  biceps: "Biceps",
  forearm: "Forearms",
  quadriceps: "Quads",
  hamstring: "Hamstrings",
  gluteal: "Glutes",
  adductors: "Adductors",
  calves: "Calves",
  tibialis: "Shins",
  abs: "Abs",
  obliques: "Obliques",
  "lower-back": "Lower back",
};

// Primary target areas shown on branch and movement muscle diagrams.
export const BRANCH_MUSCLES = {
  push: ["chest", "deltoids", "triceps"],
  pull: ["trapezius", "upper-back", "biceps", "forearm"],
  legs: [
    "quadriceps",
    "hamstring",
    "gluteal",
    "adductors",
    "calves",
    "tibialis",
  ],
  core: ["abs", "obliques", "lower-back"],
};

// The profile heatmap additionally tints knee regions to indicate leg training.
export const BRANCH_HEATMAP_PARTS = {
  ...BRANCH_MUSCLES,
  legs: [...BRANCH_MUSCLES.legs, "knees"],
};

export const NEUTRAL_BODY_PARTS = [
  "head",
  "hair",
  "neck",
  "hands",
  "feet",
  "ankles",
];

export const ALL_MUSCLE_PARTS = Object.keys(MUSCLE_LABELS);
