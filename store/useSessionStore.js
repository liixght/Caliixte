"use client";

import { useSyncExternalStore } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";

// Logged sets, held locally. There is NO database yet — `persist` simply
// mirrors the store into localStorage so logs survive a page reload during
// testing. When Supabase lands, this storage layer is what gets swapped.
//
// Set shape mirrors full_context.structural_model.data_logged_per_set:
//   { id, branchId, phase, reps, holdSeconds (nullable), note, loggedAt }

export const useSessionStore = create(
  persist(
    (set) => ({
      sets: [],

      logSet: ({ branchId, phase, reps, holdSeconds, note }) =>
        set((state) => ({
          sets: [
            ...state.sets,
            {
              id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
              branchId,
              phase,
              reps: reps ?? null,
              holdSeconds: holdSeconds ?? null,
              note: note?.trim() || "",
              loggedAt: new Date().toISOString(),
            },
          ],
        })),

      removeSet: (id) =>
        set((state) => ({ sets: state.sets.filter((s) => s.id !== id) })),
    }),
    { name: "session-log-v1" },
  ),
);

// Selector helper: sets for one phase, newest first.
export function selectSetsFor(branchId, phase) {
  return (state) =>
    state.sets
      .filter((s) => s.branchId === branchId && s.phase === phase)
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
