import { asArray } from "./dataWarnings.js";

export const REP_COUNT_CONFIRM_MULTIPLIER = 3;

// A rep count must be a positive whole number. Empty input, decimals, zero,
// negatives and unsafe integers are not valid completed sets.
export function isCompletedRepCount(value) {
  const reps = Number(value);
  return Number.isSafeInteger(reps) && reps >= 1;
}

// Return the most recent valid rep count logged for this movement, or null when
// there is no history. Old default-logged sets are still the best history we
// have; only counts the athlete has actually recorded are stored here.
export function lastLoggedRepCount(sets, movementId) {
  const logs = asArray(sets);
  for (let index = logs.length - 1; index >= 0; index -= 1) {
    const entry = logs[index];
    if (
      entry?.movementId === movementId &&
      isCompletedRepCount(entry.reps)
    ) {
      return Number(entry.reps);
    }
  }
  return null;
}

// The entry field starts from the athlete's last actual count. With no history
// a benchmark target stays empty so the target cannot be logged by accident;
// only non-benchmark variations start from their prescribed target.
export function initialRepEntry({ lastLoggedReps, benchmark, target }) {
  if (isCompletedRepCount(lastLoggedReps)) {
    return String(lastLoggedReps);
  }
  if (!benchmark && isCompletedRepCount(target)) {
    return String(target);
  }
  return "";
}

// Counts over three times the target are allowed, but need a second explicit
// submission so a typo such as 150 for 15 does not silently enter the record.
export function needsRepConfirmation(reps, target) {
  return (
    isCompletedRepCount(reps) &&
    isCompletedRepCount(target) &&
    Number(reps) > Number(target) * REP_COUNT_CONFIRM_MULTIPLIER
  );
}
