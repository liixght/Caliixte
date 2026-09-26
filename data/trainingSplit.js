import { BRANCH_ORDER } from "@/data/branches";

// An empty array is an explicit rest day; null means the athlete has not set that day.
export const WEEK_DAYS = [
  { id: "monday", label: "Monday", shortLabel: "Mon", dateIndex: 1 },
  { id: "tuesday", label: "Tuesday", shortLabel: "Tue", dateIndex: 2 },
  { id: "wednesday", label: "Wednesday", shortLabel: "Wed", dateIndex: 3 },
  { id: "thursday", label: "Thursday", shortLabel: "Thu", dateIndex: 4 },
  { id: "friday", label: "Friday", shortLabel: "Fri", dateIndex: 5 },
  { id: "saturday", label: "Saturday", shortLabel: "Sat", dateIndex: 6 },
  { id: "sunday", label: "Sunday", shortLabel: "Sun", dateIndex: 0 },
];

export const DEFAULT_TRAINING_SPLIT = {
  monday: ["push"],
  tuesday: ["core"],
  wednesday: [],
  thursday: ["pull"],
  friday: ["legs"],
  saturday: null,
  sunday: null,
};

export function cloneTrainingSplit(split = DEFAULT_TRAINING_SPLIT) {
  return Object.fromEntries(
    WEEK_DAYS.map(({ id }) => {
      const assignment = split[id];
      return [
        id,
        assignment === null
          ? null
          : Array.isArray(assignment)
            ? [...assignment]
            : DEFAULT_TRAINING_SPLIT[id] === null
              ? null
              : [...DEFAULT_TRAINING_SPLIT[id]],
      ];
    }),
  );
}

export function normalizeTrainingSplit(split) {
  return Object.fromEntries(
    WEEK_DAYS.map(({ id }) => {
      const assignment =
        split && Object.hasOwn(split, id)
          ? split[id]
          : DEFAULT_TRAINING_SPLIT[id];
      if (assignment === null) return [id, null];
      if (!Array.isArray(assignment)) {
        const fallback = DEFAULT_TRAINING_SPLIT[id];
        return [id, fallback === null ? null : [...fallback]];
      }
      return [
        id,
        [
          ...new Set(
            assignment.filter((branchId) => BRANCH_ORDER.includes(branchId)),
          ),
        ].slice(0, 2),
      ];
    }),
  );
}

export function toggleSplitBranch(split, dayId, branchId) {
  if (!WEEK_DAYS.some((day) => day.id === dayId))
    return normalizeTrainingSplit(split);
  if (!BRANCH_ORDER.includes(branchId)) return normalizeTrainingSplit(split);

  const next = cloneTrainingSplit(normalizeTrainingSplit(split));
  const selected = Array.isArray(next[dayId]) ? next[dayId] : [];

  if (selected.includes(branchId)) {
    next[dayId] = selected.filter((id) => id !== branchId);
    return next;
  }

  if (selected.length >= 2) return next;
  next[dayId] = [...selected, branchId];
  return next;
}

export function getDayId(date = new Date()) {
  return (
    WEEK_DAYS.find((day) => day.dateIndex === date.getDay())?.id ?? "monday"
  );
}

export function getScheduleForDate(split, date = new Date()) {
  const dayId = getDayId(date);
  const assignment = normalizeTrainingSplit(split)[dayId];
  return {
    dayId,
    branchIds: Array.isArray(assignment) ? assignment : [],
    isRestDay: Array.isArray(assignment) && assignment.length === 0,
    isUnscheduled: assignment === null,
  };
}

export function getScheduledBranches(split, date = new Date()) {
  return getScheduleForDate(split, date).branchIds;
}
