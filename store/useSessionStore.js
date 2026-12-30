"use client";

import { useSyncExternalStore } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { asArray } from "../lib/dataWarnings.js";
import { createId } from "../lib/id.js";
import {
  createFocusEvent,
  createResetEvent,
  createRunRecord,
  createSetRecord,
  createSkillSetRecord,
  createSkillStepEvent,
  createWorkoutRecord,
  restoreRecord,
  softDeleteRecord,
} from "../lib/records.js";
import { migrateSessionState } from "../lib/migrations.js";
import { safePersistStorage } from "../lib/storage.js";

function normalizeActiveRun(run) {
  if (!run || typeof run !== "object") return null;
  if (run.segmentStartedAt == null) return run;
  const elapsedMs =
    (run.elapsedMs || 0) + Math.max(0, Date.now() - run.segmentStartedAt);
  return { ...run, elapsedMs, segmentStartedAt: null };
}

// Append-only local training log. There is NO database yet — `persist`
// mirrors the store into localStorage. Every record is built by lib/records.js
// with a UTC createdAt, a frozen localDay and a nullable deletedAt tombstone.
// Deletions only set deletedAt; entries are never removed from their arrays.

export const useSessionStore = create(
  persist(
    (set, get) => ({
      sets: [],
      workouts: [],
      skillSets: [],
      skillStepEvents: [],
      runs: [],
      focusEvents: [],
      resetEvents: [],
      activeRun: null,
      activeWorkout: null,

      startActiveWorkout: (input) => {
        const now = new Date().toISOString();
        const workoutId = typeof input?.workoutId === "string" && input.workoutId
          ? input.workoutId
          : createId("workout");
        const workout = {
          workoutId,
          branchId: typeof input?.branchId === "string" ? input.branchId : "push",
          phase: Number.isInteger(input?.phase) ? input.phase : 1,
          exerciseIndex: Number.isInteger(input?.exerciseIndex) && input.exerciseIndex >= 0
            ? input.exerciseIndex
            : 0,
          setNumber: Number.isInteger(input?.setNumber) && input.setNumber >= 1
            ? input.setNumber
            : 1,
          side: input?.side === "left" || input?.side === "right" ? input.side : null,
          setsLogged: Number.isInteger(input?.setsLogged) && input.setsLogged >= 0
            ? input.setsLogged
            : 0,
          restEndsAt: Number.isFinite(input?.restEndsAt) ? input.restEndsAt : null,
          pendingAction:
            input?.pendingAction === "finish" || input?.pendingAction === "next-exercise"
              ? input.pendingAction
              : null,
          startedAt: typeof input?.startedAt === "string" ? input.startedAt : now,
        };
        set({ activeWorkout: workout });
        return workout;
      },

      updateActiveWorkout: (input) =>
        set((state) => {
          if (!state.activeWorkout) return state;
          return {
            activeWorkout: {
              ...state.activeWorkout,
              ...input,
            },
          };
        }),

      discardActiveWorkout: () => set({ activeWorkout: null }),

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

      finishRun: () => {
        const run = get().activeRun;
        if (!run) return null;
        const now = Date.now();
        const elapsedMs =
          run.elapsedMs +
          (run.segmentStartedAt === null
            ? 0
            : Math.max(0, now - run.segmentStartedAt));
        const record = createRunRecord({
          id: run.id,
          activityType: run.activityType,
          workoutId: run.workoutId ?? null,
          startedAt: run.startedAt,
          completedAt: new Date(now),
          durationSeconds: Math.max(1, Math.floor(elapsedMs / 1000)),
        });
        set((state) => ({
          runs: [...asArray(state.runs), record],
          activeRun: null,
        }));
        return record;
      },

      discardActiveRun: () => set({ activeRun: null }),

      // Soft reset: archive everything visible so far with one append-only
      // event. Old records remain in storage but no reader includes them.
      resetProgress: () => {
        const event = createResetEvent();
        set((state) => ({
          resetEvents: [...asArray(state.resetEvents), event],
          activeRun: null,
          activeWorkout: null,
        }));
        return event;
      },

      logSet: (input) => {
        const record = createSetRecord(input);
        set((state) => ({
          sets: [...asArray(state.sets), record],
        }));
        return record;
      },

      completeWorkout: (input) => {
        const existing = asArray(get().workouts).find(
          (workout) => workout?.id === input?.id,
        );
        if (existing) return existing;
        const record = createWorkoutRecord({
          ...input,
          startedAt: input?.startedAt ?? input?.completedAt,
        });
        set((state) => ({
          workouts: [...asArray(state.workouts), record],
        }));
        return record;
      },

      logSkillSet: (input) => {
        const record = createSkillSetRecord(input);
        set((state) => ({
          skillSets: [...asArray(state.skillSets), record],
        }));
        return record;
      },

      // Until coach-owned skill targets land, self-declared achievement is an
      // append-only event per step rather than a mutable id array.
      setSkillStepAchieved: (stepId, achieved) => {
        const event = createSkillStepEvent({ stepId, achieved });
        set((state) => ({
          skillStepEvents: [...asArray(state.skillStepEvents), event],
        }));
        return event;
      },

      setFocusPhase: (branchId, phase, source = "athlete") => {
        if (!Number.isInteger(phase) || phase < 1 || phase > 6) return null;
        const event = createFocusEvent({ branchId, phase, source });
        set((state) => ({
          focusEvents: [...asArray(state.focusEvents), event],
        }));
        return event;
      },

      removeSet: (id) =>
        set((state) => ({
          sets: softDeleteRecord(state.sets, id),
        })),

      removeSkillSet: (id) =>
        set((state) => ({
          skillSets: softDeleteRecord(state.skillSets, id),
        })),

      removeRun: (id) =>
        set((state) => ({
          runs: softDeleteRecord(state.runs, id),
        })),

      removeWorkout: (id) =>
        set((state) => ({
          workouts: softDeleteRecord(state.workouts, id),
        })),

      // Undo a delete. Only the tombstone is cleared; no record is removed.
      restoreSet: (id) =>
        set((state) => ({ sets: restoreRecord(state.sets, id) })),

      restoreSkillSet: (id) =>
        set((state) => ({ skillSets: restoreRecord(state.skillSets, id) })),

      restoreRun: (id) =>
        set((state) => ({ runs: restoreRecord(state.runs, id) })),

      restoreWorkout: (id) =>
        set((state) => ({ workouts: restoreRecord(state.workouts, id) })),
    }),
    {
      name: "session-log-v1",
      version: 8,
      storage: safePersistStorage,
      // v1: sets keyed only by branchId + phase number (no movementId).
      // v2: one movement per phase; some of those ids no longer exist.
      // v3: phases contain many movements. Unknown movement ids are repaired.
      // v4: completed guided workouts and set-to-workout links.
      // v5: skill practice sets and self-declared skill achievements.
      // v6: run history and resumable active run state.
      // v7: normalize transient run timing so active runs resume paused safely.
      // v8: append-only records, frozen localDay, tombstones, focus/reset events,
      //     skillStepEvents replacing completedSkillSteps. Never throws.
      migrate: (persisted, version) => migrateSessionState(persisted, version),
      partialize: (state) => ({
        sets: state.sets,
        workouts: state.workouts,
        skillSets: state.skillSets,
        skillStepEvents: state.skillStepEvents,
        runs: state.runs,
        focusEvents: state.focusEvents,
        resetEvents: state.resetEvents,
        activeRun: state.activeRun ? normalizeActiveRun(state.activeRun) : null,
        activeWorkout: state.activeWorkout ?? null,
      }),
    },
  ),
);

// Selector helper: visible sets for one movement, newest first.
export function selectSetsFor(movementId) {
  return (state) =>
    asArray(state.sets)
      .filter((s) => s?.deletedAt == null && s.movementId === movementId)
      .sort((a, b) =>
        String(b?.createdAt ?? b?.loggedAt ?? "").localeCompare(
          String(a?.createdAt ?? a?.loggedAt ?? ""),
        ),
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
