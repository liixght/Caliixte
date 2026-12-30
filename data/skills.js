import { BRANCH_MUSCLES } from "./muscles.js";
import { asArray, reportDataIssue } from "../lib/dataWarnings.js";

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

const LSIT_SOURCE = {
  title: "Bodyweight Fitness — L-Sit progression",
  url: "https://bodyweight.fitness/movements/l_sit",
  note: "Starting reference; build solid straight-arm support and core compression.",
};

const ELBOW_LEVER_SOURCE = {
  title: "Bodyweight Fitness — Elbow Lever progression",
  url: "https://bodyweight.fitness/movements/elbow_lever",
  note: "Starting reference; this is a separate goal path, not a planche prerequisite.",
};

const HANDSTAND_SOURCE = {
  title: "Bodyweight Fitness — Handstand progression",
  url: "https://bodyweight.fitness/movements/handstand",
  note: "Starting reference; focus on shoulder alignment, hollow body line, and wall drills.",
};

const PULLUP_SOURCE = {
  title: "Bodyweight Fitness — Pull-Up progression",
  url: "https://bodyweight.fitness/movements/pull_up",
  note: "Starting reference; build grip, scapular control, and eccentric pulling strength.",
};

const FRONT_LEVER_SOURCE = {
  title: "Bodyweight Fitness — Front Lever progression",
  url: "https://bodyweight.fitness/movements/front_lever",
  note: "Starting reference; straight-arm pulling power and core compression.",
};

const MUSCLE_UP_SOURCE = {
  title: "Calisthenics Standards — Muscle-Up progression",
  url: "https://bodyweight.fitness/movements/muscle_up",
  note: "Starting reference; explosive pulling strength and transition control.",
};

const PISTOL_SQUAT_SOURCE = {
  title: "Bodyweight Fitness — Pistol Squat progression",
  url: "https://bodyweight.fitness/movements/pistol_squat",
  note: "Starting reference; single-leg strength, knee stability, and ankle mobility.",
};

const EMPTY_MEDIA = Object.freeze({
  videoUrl: null,
  posterUrl: null,
  imageUrl: null,
});

export const SKILL_STEPS = {
  // PLANK & CORE RELATED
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

  // L-SIT RELATED
  "h-sit": {
    id: "h-sit",
    muscles: ["abs", "triceps", "deltoids"],
    media: EMPTY_MEDIA,
    name: "Bent Leg L-Sit / H-Sit",
    mode: "hold",
    cue: "Keep your legs bent as you lift yourself up into arm support.",
    regressions: [
      "Keep your feet lightly touching the floor for balance support.",
      "Perform short 3-5 second holds and build total volume.",
    ],
    linkedMovementIds: ["core-tuck-l-sit"],
  },
  "straddle-l-sit": {
    id: "straddle-l-sit",
    muscles: ["abs", "triceps", "deltoids"],
    media: EMPTY_MEDIA,
    name: "Straddle L-Sit",
    mode: "hold",
    cue: "Extend your legs in a straddled position to take on core compression tension.",
    regressions: [
      "Bring your legs closer together to reduce the leverage demand.",
      "Place hands on parallettes or blocks for extra elevation.",
    ],
    linkedMovementIds: ["core-tuck-l-sit"],
  },
  "l-sit": {
    id: "l-sit",
    muscles: ["abs", "triceps", "deltoids"],
    media: {
      ...EMPTY_MEDIA,
      posterUrl: "/images/poster-images/full-l-sit.png",
    },
    name: "Full L-Sit",
    mode: "hold",
    cue: "Legs fully extended horizontally, maintaining active shoulder depression and core compression.",
    regressions: [
      "Drop one leg down periodically to extend total hold time.",
      "Practice on parallettes to give your feet extra clearance.",
    ],
    linkedMovementIds: ["core-l-sit"],
  },

  // FROG / CROW STAND RELATED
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
    perSide: true,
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
    linkedMovementIds: [],
  },

  // HANDSTAND RELATED
  "pike-hold": {
    id: "pike-hold",
    muscles: ["deltoids", "triceps", "upper-back", "abs"],
    media: {
      ...EMPTY_MEDIA,
      posterUrl: "/images/poster-images/handstand-hold.png",
    },
    name: "Pike Hold",
    mode: "hold",
    cue: "Pike your hips high into an inverted V-shape, pressing the floor away with straight arms to load your shoulders.",
    regressions: [
      "Perform with feet on the floor before elevating them on a box.",
      "Focus on pushing through your shoulders rather than holding duration.",
    ],
    linkedMovementIds: [],
  },
  "pike-pushups": {
    id: "pike-pushups",
    muscles: ["deltoids", "triceps", "chest", "upper-back"],
    media: {
      ...EMPTY_MEDIA,
      posterUrl: "/images/poster-images/handstand-hold.png",
    },
    name: "Pike Pushups",
    mode: "reps",
    cue: "In a pike position, lower your head forward to form a tripod with your hands, then press back up forcefully.",
    regressions: [
      "Perform negatives by lowering slowly and walking feet back down.",
      "Reduce the angle of inclination to lighten the load.",
    ],
    linkedMovementIds: ["push-pike"],
  },
  "pike-lift-offs": {
    id: "pike-lift-offs",
    muscles: ["deltoids", "triceps", "abs", "lower-back"],
    media: {
      ...EMPTY_MEDIA,
      posterUrl: "/images/poster-images/handstand-hold.png",
    },
    name: "Pike Lift Offs",
    mode: "reps",
    cue: "From a wall-supported pike hold, alternate lifting one foot off the wall to build single-arm balance and shoulder stability.",
    regressions: [
      "Start with brief foot taps against the wall.",
      "Reduce inclination to decrease shoulder loading.",
    ],
    linkedMovementIds: [],
  },
  handstand: {
    id: "handstand",
    muscles: ["deltoids", "triceps", "abs", "lower-back"],
    media: {
      ...EMPTY_MEDIA,
      posterUrl: "/images/poster-images/handstand-hold.png",
    },
    name: "Handstand",
    mode: "hold",
    cue: "Full body extended straight in the air with locked arms actively pushing into the floor.",
    regressions: [
      "Perform facing a wall to practice a straight hollow body line.",
      "Have a partner spot your hips for balance calibration.",
    ],
    linkedMovementIds: [],
  },

  // PULL-UP PROGRESSION (5 STEPS)
  "pull-dead-hang": {
    id: "pull-dead-hang",
    muscles: ["forearm", "lats", "trapezius"],
    media: EMPTY_MEDIA,
    name: "Dead Hang",
    mode: "hold",
    cue: "Hang freely from the bar with an overhand grip, relaxing your lower body while maintaining a firm grip.",
    regressions: [
      "Keep toes lightly supported on a box or floor.",
      "Use an active hook grip if palm discomfort occurs.",
    ],
    linkedMovementIds: ["pull-dead-hang"],
  },
  "pull-scapular": {
    id: "pull-scapular",
    muscles: ["trapezius", "upper-back", "lats"],
    media: EMPTY_MEDIA,
    name: "Scapular Pull-Ups",
    mode: "reps",
    cue: "Hang with straight arms and pull your shoulder blades down and back without bending your elbows.",
    regressions: [
      "Perform the movement from a toe-supported dead hang.",
      "Hold the top scapular depression for 2 seconds per rep.",
    ],
    linkedMovementIds: ["pull-scapular"],
  },
  "pull-negative": {
    id: "pull-negative",
    muscles: BRANCH_MUSCLES.pull,
    media: EMPTY_MEDIA,
    name: "Negative Pull-Up",
    mode: "reps",
    cue: "Jump or step up to top chin-over-bar position, then lower yourself down in a controlled 3-5 second descent.",
    regressions: [
      "Use a box to step up smoothly without exhausting pulling muscles.",
      "Decrease lowering duration from 5s to 3s.",
    ],
    linkedMovementIds: ["pull-negative"],
  },
  "pull-band-assisted": {
    id: "pull-band-assisted",
    muscles: BRANCH_MUSCLES.pull,
    media: EMPTY_MEDIA,
    name: "Band-Assisted Pull-Up",
    mode: "reps",
    cue: "Loop a resistance band over the bar and place your foot or knee in the loop to assist full range pulling.",
    regressions: [
      "Use a thicker resistance band for greater assistance.",
      "Focus on full lockout at the bottom position.",
    ],
    linkedMovementIds: ["pull-band-assisted"],
  },
  "pull-ups": {
    id: "pull-ups",
    muscles: BRANCH_MUSCLES.pull,
    media: {
      ...EMPTY_MEDIA,
      posterUrl: "https://images.pexels.com/photos/7259823/pexels-photo-7259823.jpeg",
    },
    name: "Full Pull-Up",
    mode: "reps",
    cue: "Grip the bar tightly, depress your scapula, and pull your chest to the bar with zero momentum.",
    regressions: [
      "Aim for chin-to-bar first before building up to chest-to-bar.",
      "Use a resistance band to complete target volume.",
    ],
    linkedMovementIds: ["pull-full"],
  },

  // FRONT-LEVER RELATED
  "tucked-front-lever": {
    id: "tucked-front-lever",
    muscles: ["abs", "trapezius", "lower-back", "upper-back", "forearm"],
    media: EMPTY_MEDIA,
    name: "Tucked Front Lever",
    mode: "hold",
    cue: "Tuck your knees to your chest and pull your body up until your torso is parallel to the ground.",
    regressions: ["Perform short 3-5 second hold bursts."],
    linkedMovementIds: ["pull-tuck-front-lever-row"],
  },
  "adv-tucked-front-lever": {
    id: "adv-tucked-front-lever",
    muscles: ["abs", "trapezius", "lower-back", "upper-back", "forearm"],
    media: EMPTY_MEDIA,
    name: "Advanced Tucked Front Lever",
    mode: "hold",
    cue: "Un-tuck your knees to 90 degrees from your torso while keeping your back flat and scapula depressed.",
    regressions: ["Extend one leg periodically to gauge tension."],
    linkedMovementIds: ["pull-tuck-front-lever-row"],
  },
  "ice-cream-makers": {
    id: "ice-cream-makers",
    muscles: ["abs", "trapezius", "lower-back", "upper-back", "forearm"],
    media: EMPTY_MEDIA,
    name: "Ice Cream Makers",
    mode: "reps",
    cue: "From the top of a pull-up, lower backwards into a front lever position, then pull back up to the bar.",
    regressions: ["Perform in a tucked position before trying with extended legs."],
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
    cue: "Hold a rigid horizontal body line suspended under the bar with straight arms and active lats.",
    regressions: ["Use a straddle or single-leg front lever variation."],
    linkedMovementIds: [],
  },

  // PLANCHE RELATED
  "planche-lean": {
    id: "planche-lean",
    muscles: ["chest", "deltoids", "triceps", "abs"],
    media: EMPTY_MEDIA,
    name: "Planche lean",
    mode: "hold",
    cue: "Lean forward over your hands with elbows locked straight and scapula protracted.",
    regressions: [
      "Keep your feet closer to your hands to reduce forward lean.",
      "Place hands on an elevated surface.",
    ],
    linkedMovementIds: ["push-pseudo-planche"],
  },
  "scapular-pushups": {
    id: "scapular-pushups",
    muscles: ["chest", "deltoids", "triceps", "abs"],
    media: EMPTY_MEDIA,
    name: "Scapular Pushups",
    mode: "reps",
    cue: "In a plank or planche lean, protract and retract your shoulder blades without bending your elbows.",
    regressions: ["Perform from knees or on an elevated surface."],
    linkedMovementIds: ["push-scapular"],
  },
  "tuck-planche": {
    id: "tuck-planche",
    muscles: ["chest", "deltoids", "triceps", "abs"],
    media: EMPTY_MEDIA,
    name: "Tuck planche",
    mode: "hold",
    cue: "Lift both feet while keeping your knees tucked to your chest and arms locked straight.",
    regressions: [
      "Practice a max forward planche lean with feet grounded.",
      "Use a resistance band under your hips.",
    ],
    linkedMovementIds: [],
  },
  "advanced-tuck-planche": {
    id: "advanced-tuck-planche",
    muscles: ["chest", "deltoids", "triceps", "abs"],
    media: EMPTY_MEDIA,
    name: "Advanced tuck planche",
    mode: "hold",
    cue: "Flatten your back and extend your knees outward to 90 degrees while maintaining straight arms.",
    regressions: ["Return to a tight tuck planche."],
    linkedMovementIds: [],
  },
  "straddle-planche": {
    id: "straddle-planche",
    muscles: ["chest", "deltoids", "triceps", "abs"],
    media: {
      ...EMPTY_MEDIA,
      posterUrl: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSGjYk1EwYToNt7-RjC4zwzM9pnslcA890f_pH7OlEH3Q&s=10"
    },
    name: "Straddle planche",
    mode: "hold",
    cue: "Extend your legs wide in a straddle while keeping your body parallel to the ground.",
    regressions: ["Use a single-leg or advanced tuck variation."],
    linkedMovementIds: [],
  },
  "one-leg-planche": {
    id: "one-leg-planche",
    muscles: ["chest", "deltoids", "triceps", "abs"],
    media: EMPTY_MEDIA,
    name: "One-leg planche",
    mode: "hold",
    perSide: true,
    cue: "Extend one leg fully back while keeping the other knee tucked.",
    regressions: ["Alternate leg extension for short holds."],
    linkedMovementIds: [],
  },
  "full-planche": {
    id: "full-planche",
    muscles: ["chest", "deltoids", "triceps", "abs"],
    media: {
      ...EMPTY_MEDIA,
      posterUrl:
        // "https://images.unsplash.com/photo-1516208813382-cbaf53501037?auto=format&fit=crop&w=900&q=80",
        "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTnwwvOx9-AE0QIYhrs5Ur4OJvoqjIPz3Dnybu9leGFyg&s=10"
    },
    name: "Full planche",
    mode: "hold",
    cue: "The full straight-body hold suspended parallel to the floor.",
    regressions: ["Use a straddle or band-assisted planche."],
    linkedMovementIds: [],
  },

  // MUSCLE-UP PROGRESSION (5 STEPS)
  "pull-chest-to-bar": {
    id: "pull-chest-to-bar",
    muscles: BRANCH_MUSCLES.pull,
    media: EMPTY_MEDIA,
    name: "Chest-to-Bar Pull-Up",
    mode: "reps",
    cue: "Pull aggressively until your collarbone or lower chest touches the bar.",
    regressions: ["Build high pull-ups with a slight kip before strictly pulling to chest level."],
    linkedMovementIds: ["pull-chest-to-bar"],
  },
  "straight-bar-dip": {
    id: "straight-bar-dip",
    muscles: ["chest", "triceps", "deltoids"],
    media: EMPTY_MEDIA,
    name: "Straight Bar Dip",
    mode: "reps",
    cue: "Support yourself over a single straight bar and lower your chest to touch the bar, then drive up.",
    regressions: ["Use resistance bands or practice bench dips to build pushing power over the bar."],
    linkedMovementIds: [],
  },
  "false-grip-hang": {
    id: "false-grip-hang",
    muscles: ["forearm", "biceps", "lats"],
    media: EMPTY_MEDIA,
    name: "False Grip Hang & Pull",
    mode: "hold",
    cue: "Rest your wrists over the bar in a false grip position to eliminate the transition distance.",
    regressions: ["Practice false grip dead hangs with feet lightly supported."],
    linkedMovementIds: ["pull-active-hang"],
  },
  "muscle-up-negative": {
    id: "muscle-up-negative",
    muscles: ["lats", "triceps", "chest", "deltoids"],
    media: EMPTY_MEDIA,
    name: "Muscle-Up Negative",
    mode: "reps",
    cue: "Start atop a straight bar dip, lean forward into the turnover transition, and lower down under control.",
    regressions: ["Practice the transition phase on lower bars with feet assisting on a box."],
    linkedMovementIds: [],
  },
  "muscle-up": {
    id: "muscle-up",
    muscles: ["lats", "triceps", "chest", "deltoids", "abs"],
    media: {
      ...EMPTY_MEDIA,
      posterUrl: "https://images.pexels.com/photos/13993573/pexels-photo-13993573.jpeg"
    },
    name: "Full Bar Muscle-Up",
    mode: "reps",
    cue: "Drive an explosive pull, lean your shoulders over the bar during the transition, and press out the straight bar dip.",
    regressions: ["Use light band assistance across the hips to master turnover momentum."],
    linkedMovementIds: [],
  },

  // PISTOL SQUAT PROGRESSION (5 STEPS)
  "box-pistol-squat": {
    id: "box-pistol-squat",
    muscles: ["quads", "glutes", "hamstrings"],
    media: EMPTY_MEDIA,
    name: "Box Pistol Squat",
    mode: "reps",
    perSide: true,
    cue: "Squat down on one leg to sit lightly on a sturdy box or bench, then drive back up through your heel.",
    regressions: [
      "Increase box height to reduce depth requirement.",
      "Tap the box lightly without relaxing at the bottom.",
    ],
    linkedMovementIds: ["legs-box-pistol"],
  },
  "assisted-pistol-squat": {
    id: "assisted-pistol-squat",
    muscles: ["quads", "glutes", "hamstrings"],
    media: EMPTY_MEDIA,
    name: "Assisted Pistol Squat",
    mode: "reps",
    perSide: true,
    cue: "Hold a pole, TRX, or sturdy frame for light upper-body support while descending into a single-leg squat.",
    regressions: [
      "Use more hand assistance on the way up.",
      "Focus on keeping the non-working leg extended forward.",
    ],
    linkedMovementIds: ["legs-assisted-pistol"],
  },
  "elevated-pistol-squat": {
    id: "elevated-pistol-squat",
    muscles: ["quads", "glutes", "hamstrings"],
    media: EMPTY_MEDIA,
    name: "Elevated Pistol Squat",
    mode: "reps",
    perSide: true,
    cue: "Stand on a box or ledge so your non-working leg can drop slightly below the surface, reducing mobility demands.",
    regressions: ["Hold a light counterweight (2-5kg) in front of your chest for balance."],
    linkedMovementIds: ["legs-elevated-pistol"],
  },
  "pistol-squat-negative": {
    id: "pistol-squat-negative",
    muscles: ["quads", "glutes", "hamstrings"],
    media: EMPTY_MEDIA,
    name: "Pistol Squat Negative",
    mode: "reps",
    perSide: true,
    cue: "Lower down on one leg under strict control for 3-5 seconds to the bottom, then stand up using both legs.",
    regressions: [
      "Lower down onto a low box.",
      "Control the lowering phase without crashing into full depth.",
    ],
    linkedMovementIds: ["legs-pistol-negative"],
  },
  "full-pistol-squat": {
    id: "full-pistol-squat",
    muscles: ["quads", "glutes", "hamstrings"],
    media: {
      ...EMPTY_MEDIA,
      posterUrl: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcT09fUQ7aPJDVzAlQFcUd3pNjPsYg3mdV0_m01-pGvfFA&s=10"
    },
    name: "Full Pistol Squat",
    mode: "reps",
    perSide: true,
    cue: "Lower into a full single-leg squat with your opposite leg extended straight ahead, then drive back to standing.",
    regressions: [
      "Elevate your heel slightly on a small plate to assist ankle dorsiflexion.",
      "Hold a small weight out in front as a balance counterweight.",
    ],
    linkedMovementIds: ["legs-pistol"],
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
      "Build solid straight-arm support and core strength, then progress toward full leg extension.",
    stepIds: ["h-sit", "straddle-l-sit", "l-sit"],
    source: LSIT_SOURCE,
  },
  {
    id: "elbow-lever",
    name: "Elbow Lever",
    category: "Balance",
    difficulty: "Beginner",
    summary: "Master bent-arm balance in this beginner-friendly path.",
    stepIds: ["straddle-elbow-lever", "one-leg-elbow-lever", "elbow-lever"],
    source: ELBOW_LEVER_SOURCE,
  },
  {
    id: "handstand",
    name: "Handstand",
    category: "Balance",
    difficulty: "Intermediate",
    summary: "A full guide to unlocking foundational inverted balance.",
    stepIds: ["pike-hold", "pike-pushups", "pike-lift-offs", "handstand"],
    source: HANDSTAND_SOURCE,
  },
  {
    id: "pull-up",
    name: "Pull-Up",
    category: "Pull & Core Control",
    difficulty: "Intermediate",
    summary:
      "A 5-step progressive path from dead hangs and scapular control to unlocking your first unassisted pull-up.",
    stepIds: [
      "pull-dead-hang",
      "pull-scapular",
      "pull-negative",
      "pull-band-assisted",
      "pull-ups",
    ],
    source: PULLUP_SOURCE,
  },
  {
    id: "pistol-squat",
    name: "Pistol Squat",
    category: "Leg Skills",
    difficulty: "Intermediate",
    summary:
      "Build single-leg quad strength, ankle mobility, and balance control to master full pistol squats.",
    stepIds: [
      "box-pistol-squat",
      "assisted-pistol-squat",
      "elevated-pistol-squat",
      "pistol-squat-negative",
      "full-pistol-squat",
    ],
    source: PISTOL_SQUAT_SOURCE,
  },
  {
    id: "front-lever",
    name: "Front Lever",
    category: "Pull & Core Control",
    difficulty: "Advanced",
    summary:
      "A long-term straight-arm pull-strength progression from scapular control and tucked holds to the full hold.",
    stepIds: [
      "tucked-front-lever",
      "adv-tucked-front-lever",
      "ice-cream-makers",
      "front-lever",
    ],
    source: FRONT_LEVER_SOURCE,
  },
  {
    id: "muscle-up",
    name: "Muscle-Up",
    category: "Pull & Core Control",
    difficulty: "Advanced",
    summary:
      "Master high pulling power, dip strength, and the turnover transition to unlock your first muscle-up.",
    stepIds: [
      "pull-chest-to-bar",
      "straight-bar-dip",
      "false-grip-hang",
      "muscle-up-negative",
      "muscle-up",
    ],
    source: MUSCLE_UP_SOURCE,
  },
  {
    id: "planche",
    name: "Planche",
    category: "Straight-Arm Strength",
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
  ...new Set(asArray(SKILL_PATHS).map((path) => path?.category).filter(Boolean)),
];

for (const path of asArray(SKILL_PATHS)) {
  for (const stepId of asArray(path?.stepIds)) {
    if (!SKILL_STEPS[stepId]) {
      reportDataIssue(
        "skills",
        `Unknown skill step "${stepId}" in path "${path?.id}"; it will be skipped.`,
      );
    }
  }
}
