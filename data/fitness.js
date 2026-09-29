const NO_MEDIA = Object.freeze({
  videoUrl: null,
  posterUrl: null,
  imageUrl: null,
});

export const FITNESS_ACTIVITIES = [
  {
    id: "run-jog",
    name: "Run / Jog",
    eyebrow: "Featured · Cardio",
    description: "Choose Run or Jog to start a timer right away.",
    media: {
      ...NO_MEDIA,
      posterUrl:
        "https://images.unsplash.com/photo-1758520705254-1e9d913d78ea?auto=format&fit=crop&w=1200&q=80",
    },
  },
  {
    id: "hiit",
    name: "HIIT",
    eyebrow: "Intervals",
    description: "Short work-and-recovery circuits with optional equipment.",
    media: {
      ...NO_MEDIA,
      posterUrl:
        "https://images.unsplash.com/photo-1663054129200-d3d6cfc3e691?auto=format&fit=crop&w=1200&q=80",
    },
    safetyNote:
      "HIIT is vigorous exercise. Warm up easily for at least 5 minutes, start with the low-impact option, and keep effort controlled; extend recovery whenever needed. Stop for chest discomfort, dizziness, unusual shortness of breath, or pain. If you are new to exercise or have a health condition, check with a healthcare professional before vigorous intervals.",
    sources: [
      {
        title: "Mayo Clinic: Incorporating HIIT safely",
        url: "https://newsnetwork.mayoclinic.org/discussion/mayo-clinic-q-and-a-incorporating-hiit-can-be-effective-way-to-become-more-fit/",
      },
      {
        title: "ACE: Resistance-exercise HIIT",
        url: "https://www.acefitness.org/continuing-education/certified/november-2018/7126/an-evidence-based-guide-to-resistance-exercise-hiit/",
      },
    ],
  },
  {
    id: "tabata",
    name: "Tabata",
    eyebrow: "Intervals",
    description: "A very demanding 20-second work / 10-second rest format.",
    media: {
      ...NO_MEDIA,
      posterUrl:
        "https://images.unsplash.com/photo-1727848562663-81fec613880c?auto=format&fit=crop&w=1200&q=80",
    },
    safetyNote:
      "Classic Tabata is a very high-intensity protocol, not a beginner default. Warm up first and use it only if you are already accustomed to vigorous exercise; choose a sustainable pace and stop if you feel unwell. The bodyweight circuit is Tabata-style, not the original cycle-ergometer protocol.",
    sources: [
      {
        title: "ACSM's Health & Fitness Journal: Tabata — It's a HIIT!",
        url: "https://journals.lww.com/acsm-healthfitness/fulltext/2014/09000/tabata__it_s_a_hiit_.6.aspx",
      },
    ],
  },
  {
    id: "everyday-strength",
    name: "Age Well: Strength & Mobility",
    eyebrow: "For older adults · All abilities",
    description:
      "Gentle, supported practice for standing, walking, balance, and everyday movement.",
    media: {
      ...NO_MEDIA,
      posterUrl:
        "https://images.unsplash.com/photo-1758798469179-dea5d63257ba?auto=format&fit=crop&w=1200&q=80",
    },
    safetyNote:
      "Use a sturdy, non-slip chair or counter for support, move at a comfortable pace, and rest as needed. If you have fallen recently, feel unsteady, or have a health concern, ask a healthcare professional which movements are right for you. Stop if you feel pain, dizziness, chest discomfort, or unusual shortness of breath.",
    sources: [
      {
        title: "NHS: Strength exercises",
        url: "https://www.nhs.uk/live-well/exercise/strength-exercises/",
      },
      {
        title: "NHS: Physical activity guidelines for older adults",
        url: "https://www.nhs.uk/live-well/exercise/physical-activity-guidelines-older-adults/",
      },
      {
        title: "CDC: Physical activity for older adults",
        url: "https://www.cdc.gov/physical-activity-basics/adding-older-adults/what-counts.html",
      },
    ],
  },
];

const exercise = (id, name, cue, target) => ({
  id,
  name,
  cue,
  target,
  media: NO_MEDIA,
});

export const FITNESS_WORKOUTS = {
  hiit: [
    {
      id: "hiit-low-impact",
      name: "Low-impact starter circuit",
      level: "Low impact",
      equipment: ["Sturdy chair", "Exercise mat (optional)"],
      format: {
        workSeconds: 20,
        restSeconds: 20,
        rounds: 2,
        label: "20 sec work · 20 sec easy recovery · 2 rounds",
      },
      guidance:
        "Move briskly but keep every repetition controlled. Use the recovery interval to breathe and prepare for the next movement.",
      exercises: [
        exercise(
          "chair-squat",
          "Sit-to-stand",
          "Stand from a stable chair, then sit back slowly. Use your hands for support if needed.",
          "Controlled repetitions for 20 seconds",
        ),
        exercise(
          "wall-push-up",
          "Wall push-up",
          "Place hands on a wall at chest height; bend and straighten your elbows with your body aligned.",
          "Controlled repetitions for 20 seconds",
        ),
        exercise(
          "standing-march",
          "Supported march",
          "Hold the chair back or counter and march gently in place.",
          "Alternating steps for 20 seconds",
        ),
      ],
    },
    {
      id: "hiit-dumbbell",
      name: "Dumbbell strength intervals",
      level: "Moderate · weights",
      equipment: ["Light-to-moderate dumbbells", "Exercise mat"],
      format: {
        workSeconds: 20,
        restSeconds: 20,
        rounds: 3,
        label: "20 sec work · 20 sec recovery · 3 rounds",
      },
      guidance:
        "Choose a load that lets you keep a steady, controlled technique throughout each interval. Set the weights down before fatigue changes your form.",
      exercises: [
        exercise(
          "goblet-squat",
          "Dumbbell squat",
          "Hold one dumbbell close to your chest and sit your hips back; use a comfortable depth.",
          "Controlled repetitions for 20 seconds",
        ),
        exercise(
          "dumbbell-row",
          "Bent-over dumbbell row",
          "Hinge at the hips with a neutral back and draw the weights toward your ribs.",
          "Controlled repetitions for 20 seconds",
        ),
        exercise(
          "dumbbell-floor-press",
          "Dumbbell floor press",
          "Lie on a mat with knees bent; lower elbows gently to the floor and press the weights up.",
          "Controlled repetitions for 20 seconds",
        ),
      ],
    },
  ],
  tabata: [
    {
      id: "tabata-bike",
      name: "Classic cycle Tabata",
      level: "Advanced · vigorous",
      equipment: ["Stationary exercise bike"],
      format: {
        workSeconds: 20,
        restSeconds: 10,
        rounds: 8,
        label: "20 sec hard effort · 10 sec recovery · 8 rounds",
      },
      guidance:
        "The classic protocol was studied on a cycle ergometer. This is highly demanding: do not treat it as an entry-level workout, and use a bike setup you can control safely.",
      exercises: [
        exercise(
          "stationary-bike",
          "Stationary bike intervals",
          "Alternate a hard but controlled pedalling effort with easy pedalling during each short recovery.",
          "20 sec hard · 10 sec easy × 8",
        ),
      ],
    },
    {
      id: "tabata-bodyweight",
      name: "Bodyweight Tabata-style circuit",
      level: "Advanced · modified format",
      equipment: ["Sturdy chair", "Exercise mat (optional)"],
      format: {
        workSeconds: 20,
        restSeconds: 10,
        rounds: 2,
        label: "4 moves · 20 sec work / 10 sec rest · 2 rounds",
      },
      guidance:
        "This rotates movements and is a Tabata-style circuit, not the original single-modality research protocol. Replace any movement that is too demanding with an easier variation.",
      exercises: [
        exercise(
          "bodyweight-squat",
          "Bodyweight squat",
          "Sit hips back to a comfortable depth, then stand tall without rushing.",
          "20 seconds",
        ),
        exercise(
          "incline-push-up",
          "Incline push-up",
          "Use a stable wall or counter; keep your body in one line as you bend and press.",
          "20 seconds",
        ),
        exercise(
          "glute-bridge",
          "Glute bridge",
          "Lie on a mat with knees bent and lift hips smoothly without arching your back.",
          "20 seconds",
        ),
        exercise(
          "step-jack",
          "Step jack",
          "Step one foot out at a time instead of jumping; add arm movement only if comfortable.",
          "20 seconds",
        ),
      ],
    },
  ],
  "everyday-strength": [
    {
      id: "everyday-stand-strong",
      name: "Stand up with confidence",
      level: "Gentle · supported",
      equipment: ["Stable chair", "Counter or chair back for support"],
      format: {
        workSeconds: 30,
        restSeconds: 30,
        rounds: 1,
        label: "30 sec gentle movement · 30 sec recovery · 1 round",
      },
      guidance:
        "Start with one comfortable set. Use your hands for support when needed; build repetitions gradually rather than working to fatigue.",
      exercises: [
        exercise(
          "sit-to-stand",
          "Chair sit-to-stand",
          "Sit near the front of a stable chair, lean forward slightly, stand using your legs, then sit down slowly. Use your hands as needed.",
          "Aim for 5 slow repetitions",
        ),
        exercise(
          "supported-mini-squat",
          "Supported mini-squat",
          "Hold a stable chair back or counter and bend your knees only as far as comfortable.",
          "Aim for 5 repetitions",
        ),
        exercise(
          "supported-calf-raise",
          "Supported calf raise",
          "Hold support, lift both heels slowly, then lower with control.",
          "Aim for 5 repetitions",
        ),
        exercise(
          "supported-side-leg-raise",
          "Supported side leg raise",
          "Hold support and move one leg out to the side without leaning your trunk.",
          "Aim for 5 repetitions per side",
        ),
      ],
    },
    {
      id: "everyday-steady-steps",
      name: "Steady steps and balance",
      level: "Gentle · balance",
      equipment: ["Stable chair or counter", "Clear walking space"],
      format: {
        workSeconds: 30,
        restSeconds: 30,
        rounds: 1,
        label: "30 sec gentle movement · 30 sec recovery · 1 round",
      },
      guidance:
        "Stay close to a stable support. Keep the walking path clear and have someone nearby if balance is a concern.",
      exercises: [
        exercise(
          "sideways-walking",
          "Sideways walking",
          "Step slowly to the side, bring the other foot to meet it, and keep facing forward.",
          "5–10 steps each way",
        ),
        exercise(
          "supported-march",
          "Supported march in place",
          "Hold a chair or counter and gently lift one foot at a time.",
          "20–30 seconds, or fewer if needed",
        ),
        exercise(
          "heel-to-toe-walk",
          "Heel-to-toe walk",
          "Walk beside a wall or counter, placing one heel close in front of the other foot's toes.",
          "5 steps, with support nearby",
        ),
        exercise(
          "seated-knee-extension",
          "Seated knee extension",
          "Sit tall in a stable chair and slowly straighten one knee, then lower it.",
          "5 repetitions per side",
        ),
      ],
    },
    {
      id: "everyday-play-ready",
      name: "Everyday get-up-and-go",
      level: "Gentle · functional strength",
      equipment: ["Stable chair", "Low step with handrail (optional)"],
      format: {
        workSeconds: 30,
        restSeconds: 30,
        rounds: 1,
        label: "30 sec easy movement · 30 sec recovery · 1 round",
      },
      guidance:
        "Only use the step-up if the step and handrail are secure and the movement feels steady; otherwise skip it.",
      exercises: [
        exercise(
          "chair-sit-to-stand",
          "Chair sit-to-stand",
          "Stand from a stable chair and return slowly, using your hands for help if needed.",
          "Aim for 5 repetitions",
        ),
        exercise(
          "low-step-up",
          "Supported low step-up",
          "With a handrail or counter close by, step onto a low stable step and return carefully.",
          "Up to 5 steps per side, only if steady",
        ),
        exercise(
          "supported-calf-raise-play",
          "Supported calf raise",
          "Hold a secure support, lift your heels slowly, and lower with control.",
          "Aim for 5 repetitions",
        ),
        exercise(
          "easy-walk-practice",
          "Comfortable walking practice",
          "Walk on a clear, level path at a pace that feels steady; pause before you feel tired.",
          "1–3 minutes, or a comfortable shorter duration",
        ),
      ],
    },
  ],
};
