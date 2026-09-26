"use client";

import { useSyncExternalStore } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  DEFAULT_TRAINING_SPLIT,
  normalizeTrainingSplit,
} from "@/data/trainingSplit";

// The athlete's local profile. No auth yet — this is the client-side shape
// that the future Supabase `athletes` row will mirror.
//
//   { name, sex ('male' | 'female' | null), goal, trainingSplit, theme, onboardedAt }

export const useAthleteStore = create(
  persist(
    (set) => ({
      name: "",
      sex: null,
      goal: null,
      trainingSplit: normalizeTrainingSplit(DEFAULT_TRAINING_SPLIT),
      theme: "dark",
      onboardedAt: null,

      setName: (name) => set({ name: name.trim() }),

      setSex: (sex) => set({ sex }),

      setGoal: ({ presetId = null, text = "" }) =>
        set({ goal: { presetId, text: text.trim() } }),

      setTrainingSplit: (trainingSplit) =>
        set({ trainingSplit: normalizeTrainingSplit(trainingSplit) }),

      setTheme: (theme) => set({ theme: theme === "light" ? "light" : "dark" }),

      completeOnboarding: () => set({ onboardedAt: new Date().toISOString() }),

      reset: () =>
        set({
          name: "",
          sex: null,
          goal: null,
          trainingSplit: normalizeTrainingSplit(DEFAULT_TRAINING_SPLIT),
          theme: "dark",
          onboardedAt: null,
        }),
    }),
    {
      name: "athlete-profile-v1",
      version: 3,
      migrate: (persisted) => {
        const profile = persisted ?? {};
        return {
          ...profile,
          trainingSplit: normalizeTrainingSplit(
            profile.trainingSplit ?? DEFAULT_TRAINING_SPLIT,
          ),
          theme: profile.theme === "light" ? "light" : "dark",
        };
      },
    },
  ),
);

export function useAthleteHydrated() {
  return useSyncExternalStore(
    (onChange) => useAthleteStore.persist.onFinishHydration(onChange),
    () => useAthleteStore.persist.hasHydrated(),
    () => false,
  );
}
