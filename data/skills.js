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

const EMPTY_MEDIA = Object.freeze({
  videoUrl: null,
  posterUrl: null,
  imageUrl: null,
});

export const SKILL_STEPS = {
  // Simple movements, PLANK
  "straight-arm-plank": {
    id: "straight-arm-plank",
    muscles: ["chest", "deltoids", "triceps", "abs"],
    media: EMPTY_MEDIA,
    name: "Straight-arm plank",
    mode: "hold",
    cue: "Keep your elbows straight and shoulders active while you build a stable support hold.",
    regressions: [
      "Use an elevated surface, such as a wall or sturdy bench.",
      "Reduce the hold to a few seconds and build gradually.",
    ],
    linkedMovementIds: ["core-straight-arm-plank"],
  },
  "straddle-one-arm-plank": {
    id: "straddle-one-arm-plank",
    muscles: ["chest", "deltoids", "triceps", "obliques"],
    media: EMPTY_MEDIA,
    name: "Straddle one-arm plank",
    mode: "hold",
    cue: "A source-listed preparation step. Confirm the variation and readiness standard you want to coach before progressing.",
    regressions: [
      "Keep both hands on the floor and widen your stance for support.",
      "Practice brief weight shifts before attempting a full hold.",
    ],
    linkedMovementIds: [],
  },

  // L-SIT RELATED
  "l-sit": {
    id: "l-sit",
    muscles: ["abs", "triceps", "deltoids"],
    media: {
      ...EMPTY_MEDIA,
      posterUrl: "/images/poster-images/full-l-sit.png",
    },
    name: "Full L-Sit",
    mode: "hold",
    cue: "The final progression, legs fully extended, taking on the most tension",
    regressions: ["Drop one leg down, and make "],
    linkedMovementIds: [],
  },

  // Frog / Crow stand related
  "frog-crow-stand": {
    id: "frog-crow-stand",
    muscles: ["deltoids", "triceps", "abs"],
    media: EMPTY_MEDIA,
    name: "Frog / Crow stand",
    mode: "hold",
    cue: "Balance with your knees supported on your upper arms. Practice over a soft surface with room to step out.",
    regressions: [
      "Keep your toes lightly on the floor while shifting weight forward.",
      "Practice one foot lift at a time over a padded surface.",
    ],
    linkedMovementIds: [],
  },
  "straight-arm-frog-crow": {
    id: "straight-arm-frog-crow",
    muscles: ["deltoids", "triceps", "abs"],
    media: {
      ...EMPTY_MEDIA,
      posterUrl:
        "https://images.unsplash.com/photo-1758599879246-154f728f1c92?auto=format&fit=crop&w=900&q=80",
    },
    name: "Straight-arm Frog / Crow stand",
    mode: "hold",
    cue: "Keep your elbows locked and actively push the floor away while balancing.",
    regressions: [
      "Return to the supported-knee Frog / Crow stand.",
      "Use toe support and focus on straight arms before lifting both feet.",
    ],
    linkedMovementIds: [],
  },

  // ELBOW LEVER RELATED
  "straddle-elbow-lever": {
    id: "straddle-elbow-lever",
    muscles: ["chest", "biceps", "abs", "lower-back"],
    media: EMPTY_MEDIA,
    name: "Straddle elbow lever",
    mode: "hold",
    cue: "Find a stable balance point with your elbows supporting your torso; use a soft landing area.",
    regressions: [
      "Keep your feet on the floor while you find the elbow support position.",
      "Lift one foot at a time over a padded surface.",
    ],
    linkedMovementIds: [],
  },
  "one-leg-elbow-lever": {
    id: "one-leg-elbow-lever",
    muscles: ["chest", "biceps", "abs", "lower-back"],
    media: EMPTY_MEDIA,
    name: "One-leg elbow lever",
    mode: "hold",
    cue: "Extend one leg at a time while keeping your balance controlled.",
    regressions: [
      "Return to a straddle elbow lever with both legs bent.",
      "Extend the leg only partway and keep the other foot close to the floor.",
    ],
    linkedMovementIds: [],
  },
  "elbow-lever": {
    id: "elbow-lever",
    muscles: ["chest", "biceps", "abs", "lower-back"],
    media: {
      ...EMPTY_MEDIA,
      posterUrl: "/images/poster-images/full-elbow-lever.png",
    },
    name: "Elbow lever",
    mode: "hold",
    cue: "Extend both legs into the lever while maintaining a stable balance point.",
    regressions: [
      "Use a one-leg elbow lever or a straddle variation.",
      "Keep one or both toes lightly supported while refining your balance.",
    ],
    linkedMovementIds: ["one-leg-elbow-lever"],
  },

  // HANDSTAND RELATED

  handstand: {
    id: "handstand",
    muscles: ["chest", "biceps", "abs", "lower-back"],
    media: {
      ...EMPTY_MEDIA,
      posterUrl: "/images/poster-images/handstand-hold.png",
    },
    name: "Handstand",
    mode: "hold",
    cue: "The foundation of balance, body fully extended straight in the air, with arms fully supporting your weight.",
    regressions: [
      "Perform the handstand facing a wall, or have someone spot you and keep you in check if you lose balance. Make sure you're spending more time suspended in the air.",
    ],
    linkedMovementIds: [""],
  },
  "pike-hold": {
    id: "pike-hold",
    muscles: ["chest", "biceps", "abs", "lower-back"],
    media: {
      ...EMPTY_MEDIA,
      posterUrl: "/images/poster-images/handstand-hold.png",
    },
    name: "Pike Hold",
    mode: "hold",
    cue: "",
    regressions: [
      "Perform the handstand facing a wall, or have someone spot you and keep you in check if you lose balance. Make sure you're spending more time suspended in the air.",
    ],
    linkedMovementIds: [""],
  },
  "pike-pushups": {
    id: "pike-pushups",
    muscles: ["chest", "biceps", "abs", "lower-back"],
    media: {
      ...EMPTY_MEDIA,
      posterUrl: "/images/poster-images/handstand-hold.png",
    },
    name: "Pike Pushups",
    mode: "reps",
    cue: "Get into a pike hold, In a controlled manner, lean forwards and downwards keeping your forearm straight, and engaging your shoulders, drive back upwards and backwards till your arms are straight in a pike hold.",
    regressions: [
      "If you cannot drive back up, simply lowering down as slowly as you can build the strength for your first rep.",
    ],
    linkedMovementIds: [""],
  },
  "pike-lift-offs": {
    id: "pike-lift-offs",
    muscles: ["chest", "biceps", "abs", "lower-back"],
    media: {
      ...EMPTY_MEDIA,
      posterUrl: "/images/poster-images/handstand-hold.png",
    },
    name: "Pike Lift Offs",
    mode: "reps",
    cue: "",
    regressions: [""],
    linkedMovementIds: [""],
  },

  // FRONT-LEVER RELATED
  "tucked-front-lever": {
    id: "tucked-front-lever",
    muscles: ["abs", "trapezius", "lower-back", "upper-back", "forearm"],
    media: {
      ...EMPTY_MEDIA,
    },
    name: "Tucked Front Lever",
    mode: "hold",
    cue: "Grab the bar tightly and tuck your knees to your chest as you begin pulling your body upwards till your back is parallel to the ground.",
    regressions: ["do it in short bursts if you cannot hold for long enough"],
    linkedMovementIds: [],
  },
  "adv-tucked-front-lever": {
    id: "adv-tucked-front-lever",
    muscles: ["abs", "trapezius", "lower-back", "upper-back", "forearm"],
    media: {
      ...EMPTY_MEDIA,
    },
    name: "Advanced Tucked Front Lever",
    mode: "hold",
    cue: "From a tucked front lever slowly move your knees away from your chest while engaging your scapula and upper back tightly.",
    regressions: ["Extend and alternate one leg to reduce tension."],
    linkedMovementIds: [],
  },
  "ice-cream-makers": {
    id: "ice-cream-makers",
    muscles: ["abs", "trapezius", "lower-back", "upper-back", "forearm"],
    media: {
      ...EMPTY_MEDIA,
    },
    name: "Ice Cream Makers",
    mode: "reps",
    cue: "Position yourself at the top of a pull up, engage your core and stiffen your body, gain some momentum through a slight swing and quickly lower yourself down by pushing away from the bar while raising your legs until you are in a full front lever position for a second, then pull yourself back up to the starting position. Repeat for reps.",
    regressions: ["Extend and alternate one leg to reduce tension."],
    linkedMovementIds: [],
  },
  "front-lever": {
    id: "front-lever",
    muscles: ["abs", "trapezius", "lower-back", "upper-back", "forearm"],
    media: {
      ...EMPTY_MEDIA,
      posterUrl: "/images/poster-images/full-front-lever.png",
    },
    name: "Full Front Lever",
    mode: "hold",
    cue: "Lean forward over your hands with elbows straight. Increase the lean gradually and stop if you feel joint pain.",
    regressions: [
      "Keep your feet on the floor and use a smaller forward lean.",
      "Place your hands on an elevated surface to reduce loading.",
    ],
    linkedMovementIds: [],
  },

  // PLANCHE RELATED
  "planche-lean": {
    id: "planche-lean",
    muscles: ["chest", "deltoids", "triceps", "abs"],
    media: EMPTY_MEDIA,
    name: "Planche lean",
    mode: "hold",
    cue: "Lean forward over your hands with elbows straight. Increase the lean gradually and stop if you feel joint pain.",
    regressions: [
      "Keep your feet on the floor and use a smaller forward lean.",
      "Place your hands on an elevated surface to reduce loading.",
    ],
    linkedMovementIds: [],
  },
  "scapular-pushups": {
    id: "scapular-pushups",
    muscles: ["chest", "deltoids", "triceps", "abs"],
    media: EMPTY_MEDIA,
    name: "Scapular Pushups",
    mode: "reps",
    cue: "While in a stable planche lean, continously protract and retract your scapula for reps.",
    regressions: [
      "Keep your feet on the floor and use a smaller forward lean.",
      "Place your hands on an elevated surface to reduce loading.",
    ],
    linkedMovementIds: [],
  },
  "tuck-planche": {
    id: "tuck-planche",
    muscles: ["chest", "deltoids", "triceps", "abs"],
    media: {
      ...EMPTY_MEDIA,
      // videoUrl: "/media/Demonstrations/TuckPlanchePU.mp4",
      // Optional:
      // posterUrl: "/media/Demonstrations/TuckPlanchePU-poster.jpg",
    },

    name: "Tuck planche",
    mode: "hold",
    cue: "Lift both feet while keeping your knees tucked and elbows straight.",
    regressions: [
      "Practice a planche lean with both feet grounded.",
      "Use a resistance band under your hips for light assistance.",
    ],
    linkedMovementIds: [],
  },
  "advanced-tuck-planche": {
    id: "advanced-tuck-planche",
    muscles: ["chest", "deltoids", "triceps", "abs"],
    media: {
      ...EMPTY_MEDIA,
      // videoUrl: "/media/Demonstrations/TuckPlanchePU.mp4",
      // Optional:
      // posterUrl: "/media/Demonstrations/TuckPlanchePU-poster.jpg",
    },

    name: "Advanced tuck planche",
    mode: "hold",
    cue: "Open the tuck gradually while maintaining straight arms and active shoulder protraction.",
    regressions: [
      "Return to a tighter tuck planche.",
      "Use band assistance and open the hips only slightly.",
    ],
    linkedMovementIds: [],
  },
  "straddle-planche": {
    id: "straddle-planche",
    muscles: ["chest", "deltoids", "triceps", "abs"],
    media: EMPTY_MEDIA,
    name: "Straddle planche",
    mode: "hold",
    cue: "Extend the legs into a straddle while keeping the body supported on straight arms.",
    regressions: [
      "Use an advanced tuck or one-leg planche variation.",
      "Reduce the leg extension and keep the hold brief.",
    ],
    linkedMovementIds: [],
  },
  "one-leg-planche": {
    id: "one-leg-planche",
    muscles: ["chest", "deltoids", "triceps", "abs"],
    media: EMPTY_MEDIA,
    name: "One-leg planche",
    mode: "hold",
    cue: "Extend one leg at a time while keeping the hips level and shoulders active.",
    regressions: [
      "Return to tuck planche with both knees tucked.",
      "Extend one leg only briefly, keeping the other knee close to your chest.",
    ],
    linkedMovementIds: [],
  },
  "full-planche": {
    id: "full-planche",
    muscles: ["chest", "deltoids", "triceps", "abs"],
    media: {
      ...EMPTY_MEDIA,
      posterUrl:
        "https://images.unsplash.com/photo-1516208813382-cbaf53501037?auto=format&fit=crop&w=900&q=80",
    },
    name: "Full planche",
    mode: "hold",
    cue: "The full straight-body hold. Treat this as a long-term skill and progress conservatively.",
    regressions: [
      "Use a straddle, one-leg, or advanced tuck progression.",
      "Use band assistance and stop before your form breaks down.",
    ],
    linkedMovementIds: [],
  },
};

// SKILL PATHS

export const SKILL_PATHS = [
  {
    id: "frog-crow",
    name: "Frog / Crow Stand",
    category: "Balance",
    difficulty: "Beginner",
    summary:
      "Build a first supported arm balance, then progress toward straight-arm control.",
    stepIds: [
      "straight-arm-plank",
      "planche-lean",
      "frog-crow-stand",
      "straight-arm-frog-crow",
    ],
    source: BALANCE_SOURCE,
  },
  {
    id: "l-sit",
    name: "L-Sit",
    category: "Core",
    difficulty: "Beginner",
    summary:
      "Build solid Straight arm support, and Core strength, then progress slowly towards full leg extension",
    stepIds: [
      "straight-arm-plank",
      "straddle-one-arm-plank",
      "planche-lean",
      "frog-crow-stand",
      "straight-arm-frog-crow",
      "l-sit",
    ],
    source: BALANCE_SOURCE,
  },

  // ELBOW-LEVER
  {
    id: "elbow-lever",
    name: "Elbow Lever",
    category: "Balance",
    difficulty: "Beginner",
    summary: "Master bent-arm balance in this beginner friendly path.",
    stepIds: ["straddle-elbow-lever", "one-leg-elbow-lever", "elbow-lever"],
    source: ELBOW_LEVER_SOURCE,
  },

  // HANDSTAND
  {
    id: "handstand",
    name: "Handstand",
    category: "Balance",
    difficulty: "Intermediary",
    summary: "A full guide to unlocking foundational balance.",
    stepIds: ["pike-hold", "pike-pushups", "pike-lift-offs", "handstand"],
    source: "",
  },

  // FRONT-LEVER
  {
    id: "front-lever",
    name: "Front lever",
    category: "Pull Strength & Core Control",
    difficulty: "Advanced",
    summary:
      "A long-term straight-arm pull-strength progression from scapular control and tucked holds to the full hold.",
    stepIds: [
      "tucked-front-lever",
      "adv-tucked-front-lever",
      "ice-cream-makers",
      "front-lever",
    ],
    source: "",
  },

  // PLANCHE
  {
    id: "planche",
    name: "Planche",
    category: "Straight-arm strength",
    difficulty: "Elite",
    summary:
      "A long-term straight-arm strength progression from leans to the full hold.",
    stepIds: [
      "straight-arm-plank",
      "planche-lean",
      "scapular-pushups",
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
