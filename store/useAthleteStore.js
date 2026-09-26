"use client";

import { useSyncExternalStore } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";

// The athlete's local profile. No auth yet — this is the client-side shape
// that the future Supabase `athletes` row will mirror.
//
//   { name, sex ('male' | 'female' | null — body model for the heatmap; null falls back to male), goal: { presetId (nullable), text (free text, may be "") }, onboardedAt }

export const useAthleteStore = create(
  persist(
    (set) => ({
      name: "",
      sex: null,
      goal: null,
      onboardedAt: null,

      setName: (name) => set({ name: name.trim() }),

      setSex: (sex) => set({ sex }),

      setGoal: ({ presetId = null, text = "" }) =>
        set({ goal: { presetId, text: text.trim() } }),

      completeOnboarding: () => set({ onboardedAt: new Date().toISOString() }),

      reset: () => set({ name: "", sex: null, goal: null, onboardedAt: null }),
    }),
    { name: "athlete-profile-v1" },
  ),
);

export function useAthleteHydrated() {
  return useSyncExternalStore(
    (onChange) => useAthleteStore.persist.onFinishHydration(onChange),
    () => useAthleteStore.persist.hasHydrated(),
    () => false,
  );
}
