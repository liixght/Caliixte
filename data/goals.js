// Goal presets shown in onboarding.
// PLACEHOLDERS — the spec lists no presets, so these are obvious starting
// points for the coach to edit. The `casual` flag marks goals that will later
// default to the non-Skills-chasing display mode.

export const GOAL_PRESETS = [
  { id: "first-pullup", label: "My first pull-up", casual: false },
  { id: "muscle-up", label: "Muscle-up", casual: false },
  { id: "planche", label: "Planche", casual: false },
  { id: "front-lever", label: "Front lever", casual: false },
  { id: "handstand", label: "Handstand", casual: false },
  { id: "pistol-squat", label: "Full pistol squat", casual: false },
  { id: "general-strength", label: "Get stronger overall", casual: true },
  { id: "toned", label: "Get lean & toned", casual: true },
];

export function getGoalLabel(goal) {
  if (!goal) return null;
  if (goal.text) return goal.text;
  const preset = GOAL_PRESETS.find((g) => g.id === goal.presetId);
  return preset?.label ?? null;
}
