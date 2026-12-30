import { asArray } from "./dataWarnings.js";

function positiveInteger(value, fallback = 1) {
  return Number.isFinite(value) && value > 0
    ? Math.max(1, Math.floor(value))
    : fallback;
}

export function workoutTimeline(workout) {
  const workSeconds = positiveInteger(workout?.format?.workSeconds, 0);
  const restSeconds = positiveInteger(workout?.format?.restSeconds, 0);
  const safeRounds = positiveInteger(workout?.format?.rounds, 1);
  const exercises = asArray(workout?.exercises);

  if (!workSeconds || exercises.length === 0) return [];

  const totalMovements = exercises.length * safeRounds;
  const timeline = [];

  for (let round = 0; round < safeRounds; round += 1) {
    for (
      let exerciseIndex = 0;
      exerciseIndex < exercises.length;
      exerciseIndex += 1
    ) {
      const movementNumber = round * exercises.length + exerciseIndex + 1;
      const exercise = exercises[exerciseIndex];

      timeline.push({
        type: "work",
        durationSeconds: workSeconds,
        exercise,
        exerciseIndex,
        movementNumber,
        totalMovements,
        round: round + 1,
        rounds: safeRounds,
      });

      if (restSeconds && movementNumber < totalMovements) {
        const nextMovementNumber = movementNumber + 1;
        const nextRound =
          Math.floor((nextMovementNumber - 1) / exercises.length) + 1;
        const nextExerciseIndex =
          (nextMovementNumber - 1) % exercises.length;

        timeline.push({
          type: "rest",
          durationSeconds: restSeconds,
          exercise: exercises[nextExerciseIndex],
          exerciseIndex: nextExerciseIndex,
          movementNumber: nextMovementNumber,
          totalMovements,
          round: nextRound,
          rounds: safeRounds,
        });
      }
    }
  }

  return timeline;
}

export function workoutTimelineDuration(timeline) {
  return asArray(timeline).reduce(
    (total, interval) =>
      total +
      (Number.isFinite(interval?.durationSeconds)
        ? Math.max(0, interval.durationSeconds)
        : 0),
    0,
  );
}

export function countdownCueSeconds(remainingSeconds) {
  if (!Number.isFinite(remainingSeconds)) return null;
  if (remainingSeconds <= 3 && remainingSeconds >= 1) {
    return Math.ceil(remainingSeconds);
  }
  return null;
}

export function intervalAt(timeline, elapsedSeconds) {
  if (!Number.isFinite(elapsedSeconds) || elapsedSeconds < 0) return null;

  let elapsed = elapsedSeconds;
  for (const interval of asArray(timeline)) {
    const duration = Number.isFinite(interval?.durationSeconds)
      ? interval.durationSeconds
      : 0;
    if (elapsed < duration) {
      return {
        ...interval,
        remainingSeconds: duration - elapsed,
      };
    }
    elapsed -= duration;
  }
  return null;
}
