"use client";

import { useMemo } from "react";
import { visibleRecords } from "@/lib/records";
import { useHydrated, useSessionStore } from "@/store/useSessionStore";

const EMPTY_VISIBLE = Object.freeze({
  sets: Object.freeze([]),
  workouts: Object.freeze([]),
  skillSets: Object.freeze([]),
  skillStepEvents: Object.freeze([]),
  runs: Object.freeze([]),
  focusEvents: Object.freeze([]),
  resetAt: null,
  hydrated: false,
});

// One hydrated view of the append-only log. Every screen reads this instead of
// filtering raw arrays itself: tombstones and records older than the latest
// reset are already excluded.
export function useVisibleSession() {
  const hydrated = useHydrated();
  const sets = useSessionStore((state) => state.sets);
  const workouts = useSessionStore((state) => state.workouts);
  const skillSets = useSessionStore((state) => state.skillSets);
  const skillStepEvents = useSessionStore((state) => state.skillStepEvents);
  const runs = useSessionStore((state) => state.runs);
  const focusEvents = useSessionStore((state) => state.focusEvents);
  const resetEvents = useSessionStore((state) => state.resetEvents);

  return useMemo(() => {
    if (!hydrated) return EMPTY_VISIBLE;
    return {
      ...visibleRecords({
        sets,
        workouts,
        skillSets,
        skillStepEvents,
        runs,
        focusEvents,
        resetEvents,
      }),
      hydrated: true,
    };
  }, [
    hydrated,
    sets,
    workouts,
    skillSets,
    skillStepEvents,
    runs,
    focusEvents,
    resetEvents,
  ]);
}
