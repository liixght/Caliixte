"use client";

import { useSyncExternalStore } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  DEFAULT_TRAINING_SPLIT,
  normalizeTrainingSplit,
} from "@/data/trainingSplit";
import { validateAthleteName } from "@/lib/moderation";
import { safePersistStorage } from "@/lib/storage";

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
      remindersEnabled: false,
      soundsEnabled: true,
      lastSplitReminderDay: null,
      lastSkillReminderDay: null,

      // Returns a result instead of void so callers can surface the reason.
      // Every name write goes through here, so no screen can bypass the rule.
      setName: (name) => {
        const result = validateAthleteName(name);
        if (!result.ok) return result;
        set({ name: result.name });
        return result;
      },

      setSex: (sex) => set({ sex }),

      setGoal: ({ presetId = null, text = "" }) =>
        set({ goal: { presetId, text: text.trim() } }),

      setTrainingSplit: (trainingSplit) =>
        set({ trainingSplit: normalizeTrainingSplit(trainingSplit) }),

      setTheme: (theme) => set({ theme: theme === "light" ? "light" : "dark" }),

      setRemindersEnabled: (enabled) => set({ remindersEnabled: Boolean(enabled) }),
      setSoundsEnabled: (enabled) => set({ soundsEnabled: enabled !== false }),
      setLastSplitReminderDay: (dayKey) => set({ lastSplitReminderDay: dayKey || null }),
      setLastSkillReminderDay: (dayKey) => set({ lastSkillReminderDay: dayKey || null }),

      completeOnboarding: () => set({ onboardedAt: new Date().toISOString() }),

      reset: () =>
        set({
          name: "",
          sex: null,
          goal: null,
          trainingSplit: normalizeTrainingSplit(DEFAULT_TRAINING_SPLIT),
          theme: "dark",
          onboardedAt: null,
          remindersEnabled: false,
          soundsEnabled: true,
          lastSplitReminderDay: null,
          lastSkillReminderDay: null,
        }),
    }),
    {
      name: "athlete-profile-v1",
      version: 5,
      storage: safePersistStorage,
      migrate: (persisted) => {
        const profile = persisted ?? {};
        return {
          ...profile,
          trainingSplit: normalizeTrainingSplit(
            profile.trainingSplit ?? DEFAULT_TRAINING_SPLIT,
          ),
          theme: profile.theme === "light" ? "light" : "dark",
          remindersEnabled: Boolean(profile.remindersEnabled),
          soundsEnabled: profile.soundsEnabled !== false,
          lastSplitReminderDay: profile.lastSplitReminderDay ?? null,
          lastSkillReminderDay: profile.lastSkillReminderDay ?? null,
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
