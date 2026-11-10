"use client";

import { useSyncExternalStore } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { getBenchmark, getMovement } from "@/data/branches";
import { asArray } from "@/lib/dataWarnings";
import { createId } from "@/lib/id";

function normalizeActiveRun(run) {
  if (!run || typeof run !== "object") return null;
  if (run.segmentStartedAt == null) return run;
  const elapsedMs =
    (run.elapsedMs || 0) + Math.max(0, Date.now() - run.segmentStartedAt);
  return { ...run, elapsedMs, segmentStartedAt: null };
}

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
      runs: [],
      activeRun: null,

      startRun: (activityType, workoutId = null) =>
        set((state) => {
          if (state.activeRun) return state;
          const now = Date.now();
          return {
            activeRun: {
              id: createId("run"),
              activityType,
              workoutId,
              startedAt: new Date(now).toISOString(),
              elapsedMs: 0,
              segmentStartedAt: now,
            },
          };
        }),

      pauseRun: () =>
        set((state) => {
          const run = state.activeRun;
          if (!run || run.segmentStartedAt === null) return state;
          return {
            activeRun: {
              ...run,
              elapsedMs:
                run.elapsedMs + Math.max(0, Date.now() - run.segmentStartedAt),
              segmentStartedAt: null,
            },
          };
        }),

      resumeRun: () =>
        set((state) => {
          const run = state.activeRun;
          if (!run || run.segmentStartedAt !== null) return state;
          return { activeRun: { ...run, segmentStartedAt: Date.now() } };
        }),

      finishRun: () =>
        set((state) => {
          const run = state.activeRun;
          if (!run) return state;
          const now = Date.now();
          const elapsedMs =
            run.elapsedMs +
            (run.segmentStartedAt === null
              ? 0
              : Math.max(0, now - run.segmentStartedAt));
          return {
            runs: [
              {
                id: run.id,
                activityType: run.activityType,
                workoutId: run.workoutId ?? null,
                startedAt: run.startedAt,
                completedAt: new Date(now).toISOString(),
                durationSeconds: Math.max(1, Math.floor(elapsedMs / 1000)),
              },
              ...asArray(state.runs),
            ],
            activeRun: null,
          };
        }),

      discardActiveRun: () => set({ activeRun: null }),

      resetProgress: () =>
        set({
          sets: [],
          workouts: [],
          skillSets: [],
          completedSkillSteps: [],
          runs: [],
          activeRun: null,
        }),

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
            ...asArray(state.sets),
            {
              id: createId("set"),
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
            ...asArray(state.workouts).filter((workout) => workout.id !== id),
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
            ...asArray(state.skillSets),
            {
              id: createId("skill-set"),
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
            ? [...new Set([...asArray(state.completedSkillSteps), stepId])]
            : asArray(state.completedSkillSteps).filter((id) => id !== stepId),
        })),

      removeSet: (id) =>
        set((state) => ({
          sets: asArray(state.sets).filter((s) => s?.id !== id),
        })),
    }),
    {
      name: "session-log-v1",
      version: 7,
      // v1: sets keyed only by branchId + phase number (no movementId).
      // v2: one movement per phase; some of those ids no longer exist.
      // v3: phases contain many movements. Any set whose movementId is unknown
      //     is re-pointed at its phase's benchmark so history is never orphaned.
      // v4: add completed guided workout records and set-to-workout links.
      // v5: add skill-step practice sets and saved skill achievements.
      // v6: add run history and resumable active run state.
      // v7: normalize transient run timing so active runs resume paused safely.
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
        if (version < 6) {
          persisted.runs = persisted.runs ?? [];
          persisted.activeRun = persisted.activeRun ?? null;
        }
        if (version < 7) {
          persisted.activeRun = normalizeActiveRun(persisted.activeRun);
        } else if (persisted?.activeRun?.segmentStartedAt != null) {
          persisted.activeRun = normalizeActiveRun(persisted.activeRun);
        }
        return persisted;
      },
      partialize: (state) => ({
        sets: state.sets,
        workouts: state.workouts,
        skillSets: state.skillSets,
        completedSkillSteps: state.completedSkillSteps,
        runs: state.runs,
        activeRun: state.activeRun ? normalizeActiveRun(state.activeRun) : null,
      }),
    },
  ),
);

// Selector helper: sets for one movement, newest first.
// Call with a stable `sets` array and wrap in useMemo — see BottomSheet.
export function selectSetsFor(movementId) {
  return (state) =>
    asArray(state.sets)
      .filter((s) => s.movementId === movementId)
      .sort((a, b) =>
        String(b?.loggedAt ?? "").localeCompare(String(a?.loggedAt ?? "")),
      );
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
