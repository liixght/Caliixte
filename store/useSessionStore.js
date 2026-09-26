"use client";

import { useSyncExternalStore } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { getBenchmark, getMovement } from "@/data/branches";

// Logged sets, held locally. There is NO database yet — `persist` mirrors the
// store into localStorage. This is deliberately the local-first layer: when
// Supabase lands, writes still hit this store instantly and a sync layer
// pushes them to the server in the background.
//
// Set shape mirrors full_context.structural_model.data_logged_per_set:
//   { id, workoutId, movementId, branchId, phase, reps, holdSeconds (nullable), note, loggedAt }
// `movementId` is the durable key. `branchId`/`phase` are denormalised for display.
// Completed guided workouts, skill practice sets, and achieved skill steps are persisted separately.

export const useSessionStore = create(
  persist(
    (set) => ({
      sets: [],
      workouts: [],
      skillSets: [],
      completedSkillSteps: [],

      logSet: ({
        workoutId,
        movementId,
        branchId,
        phase,
        reps,
        holdSeconds,
        note,
      }) =>
        set((state) => ({
          sets: [
            ...state.sets,
            {
              id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
              workoutId: workoutId ?? null,
              movementId,
              branchId,
              phase,
              reps: reps ?? null,
              holdSeconds: holdSeconds ?? null,
              note: note?.trim() || "",
              loggedAt: new Date().toISOString(),
            },
          ],
        })),

      completeWorkout: ({ id, branchId, phase, setCount, notes }) =>
        set((state) => ({
          workouts: [
            ...state.workouts.filter((workout) => workout.id !== id),
            {
              id,
              branchId,
              phase,
              setCount,
              notes: notes?.trim() || "",
              completedAt: new Date().toISOString(),
            },
          ],
        })),

      logSkillSet: ({ pathId, stepId, reps, holdSeconds, note }) =>
        set((state) => ({
          skillSets: [
            ...state.skillSets,
            {
              id: `skill-set-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
              pathId,
              stepId,
              reps: reps ?? null,
              holdSeconds: holdSeconds ?? null,
              note: note?.trim() || "",
              loggedAt: new Date().toISOString(),
            },
          ],
        })),

      setSkillStepAchieved: (stepId, achieved) =>
        set((state) => ({
          completedSkillSteps: achieved
            ? [...new Set([...state.completedSkillSteps, stepId])]
            : state.completedSkillSteps.filter((id) => id !== stepId),
        })),

      removeSet: (id) =>
        set((state) => ({ sets: state.sets.filter((s) => s.id !== id) })),
    }),
    {
      name: "session-log-v1",
      version: 5,
      // v1: sets keyed only by branchId + phase number (no movementId).
      // v2: one movement per phase; some of those ids no longer exist.
      // v3: phases contain many movements. Any set whose movementId is unknown
      //     is re-pointed at its phase's benchmark so history is never orphaned.
      // v4: add completed guided workout records and set-to-workout links.
      // v5: add skill-step practice sets and saved skill achievements.
      migrate: (persisted, version) => {
        if (version < 3) {
          persisted.sets = (persisted.sets ?? []).map((s) => {
            if (s.movementId && getMovement(s.movementId)) return s;
            const fallback =
              getBenchmark(s.branchId, s.phase)?.id ?? s.movementId ?? null;
            return { ...s, movementId: fallback };
          });
        }
        if (version < 4) {
          persisted.workouts = persisted.workouts ?? [];
        }
        if (version < 5) {
          persisted.skillSets = persisted.skillSets ?? [];
          persisted.completedSkillSteps = persisted.completedSkillSteps ?? [];
        }
        return persisted;
      },
    },
  ),
);

// Selector helper: sets for one movement, newest first.
// Call with a stable `sets` array and wrap in useMemo — see BottomSheet.
export function selectSetsFor(movementId) {
  return (state) =>
    state.sets
      .filter((s) => s.movementId === movementId)
      .sort((a, b) => b.loggedAt.localeCompare(a.loggedAt));
}

// The persisted store hydrates on the client after first paint. Components
// that render persisted data should wait for this to avoid SSR mismatches.
export function useHydrated() {
  return useSyncExternalStore(
    (onChange) => useSessionStore.persist.onFinishHydration(onChange),
    () => useSessionStore.persist.hasHydrated(),
    () => false,
  );
}
