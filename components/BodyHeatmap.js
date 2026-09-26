"use client";

// Personal heatmap: anatomical front/back muscle models from
// @mjcdev/react-body-highlighter (MIT — web port of react-native-body-highlighter,
// which has both MALE and FEMALE models; the previous library was male-only).
// Muscle regions map to the four foundation branches (this app logs sets per
// branch, not per muscle) and light up in warm neutral intensity by recency.
//
//   hot  = trained today          warm = 1–3 days ago
//   cool = 4–7 days ago           idle = 8+ days / never
//
// Props:
//   tiers  { push, pull, legs, core } — values from lib/progress.heatTier
//   sex    'male' | 'female' | null (falls back to male)

import Body from "@mjcdev/react-body-highlighter";
import { BRAND_COLOR_GOLD, BRAND_COLOR_LIGHT_ACCENT } from "@/config";
import { useAthleteStore } from "@/store/useAthleteStore";

// The library colors a part as colors[intensity - 1]. Recency tiers are
// encoded as intensities; every part is passed explicitly because unlisted
// parts fall back to the library's slate-grey defaults (off-palette).
const TIER_INTENSITY = { idle: 1, cool: 2, warm: 3, hot: 4 };
const PALETTES = {
  dark: {
    colors: ["#24211D", "#70562F", "#B28C46", BRAND_COLOR_GOLD],
    border: "#726044",
  },
  light: {
    colors: ["#D6CFC3", "#B4A17F", "#94713D", BRAND_COLOR_LIGHT_ACCENT],
    border: "#86755A",
  },
};

// Which of the library's body-part slugs each branch lights up.
// ("deltoids" is a single slug covering front+rear — assigned to Push.)
const BRANCH_PARTS = {
  push: ["chest", "deltoids", "triceps"],
  pull: ["trapezius", "upper-back", "biceps", "forearm"],
  legs: [
    "quadriceps",
    "hamstring",
    "gluteal",
    "adductors",
    "calves",
    "tibialis",
    "knees",
  ],
  core: ["abs", "obliques", "lower-back"],
};

// Non-muscle parts, always idle-colored so nothing renders off-palette.
const NEUTRAL_PARTS = ["head", "hair", "neck", "hands", "feet", "ankles"];

function toModelData(tiers) {
  const data = NEUTRAL_PARTS.map((slug) => ({ slug, intensity: 1 }));
  for (const [branchId, parts] of Object.entries(BRANCH_PARTS)) {
    const intensity = TIER_INTENSITY[tiers[branchId]] ?? 1;
    for (const slug of parts) data.push({ slug, intensity });
  }
  return data;
}

export default function BodyHeatmap({ tiers, sex }) {
  const theme = useAthleteStore((state) => state.theme);
  const { colors, border } = PALETTES[theme === "light" ? "light" : "dark"];
  const legend = [
    { color: colors[3], label: "Today" },
    { color: colors[2], label: "1–3 days" },
    { color: colors[1], label: "4–7 days" },
    { color: colors[0], label: "Resting" },
  ];
  const data = toModelData(tiers);
  const modelProps = {
    data,
    colors,
    gender: sex === "female" ? "female" : "male",
    border,
  };

  return (
    <div>
      <div className="heatmap-model mx-auto grid max-w-xs grid-cols-2 gap-6 px-2">
        <Body side="front" {...modelProps} />
        <Body side="back" {...modelProps} />
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
        {legend.map(({ color, label }) => (
          <span
            key={label}
            className="flex items-center gap-1.5 text-xs text-[#8a7040]"
          >
            <span
              aria-hidden="true"
              className="h-2.5 w-2.5 rounded-full border border-[#3d3000]"
              style={{ backgroundColor: color }}
            />
            {label}
          </span>
        ))}
      </div>
    </div>
  );
}
