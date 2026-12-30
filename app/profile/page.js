"use client";

// Profile / My Progress screen. Local-only, derived entirely from the athlete
// profile and logged sets — no social features (no followers/following; the
// stat pills show training volume instead). The body heatmap maps branches to
// muscle regions; a per-branch snapshot sits where the future radar chart will.

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BRANCHES,
  BRANCH_ORDER,
  PHASE_LABELS,
  getBenchmark,
} from "@/data/branches";
import { getGoalLabel } from "@/data/goals";
import BodyHeatmap from "@/components/BodyHeatmap";
import BrandMark from "@/components/BrandMark";
import TrainingSplitEditor from "@/components/TrainingSplitEditor";
import {
  cloneTrainingSplit,
  WEEK_DAYS,
  getScheduleForDate,
} from "@/data/trainingSplit";
import { NAME_MAX_LENGTH } from "@/lib/moderation";
import { useSessionStore } from "@/store/useSessionStore";
import { useVisibleSession } from "@/lib/useVisibleSession";
import { effectiveFocus, focusFlags } from "@/lib/progression";
import { useAthleteStore } from "@/store/useAthleteStore";
import { useSessionExitGuard } from "@/components/SessionExitGuard";
import {
  ensureNotificationPermission,
  notificationsSupported,
  registerReminderServiceWorker,
} from "@/lib/notifications";
import {
  sessionDayCount,
  dayStreak,
  daysSinceBranchTrained,
  heatTier,
  branchHasActivity,
} from "@/lib/progress";
import { createDataExport, serializeDataExport } from "@/lib/exportData";

function initialsOf(name) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  return parts
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join("");
}

export default function ProfileScreen() {
  const router = useRouter();
  const athleteName = useAthleteStore((s) => s.name);
  const athleteSex = useAthleteStore((s) => s.sex);
  const goalLabel = getGoalLabel(useAthleteStore((s) => s.goal));
  const onboardedAt = useAthleteStore((s) => s.onboardedAt);
  const trainingSplit = useAthleteStore((s) => s.trainingSplit);
  const setTrainingSplit = useAthleteStore((s) => s.setTrainingSplit);
  const setAthleteName = useAthleteStore((s) => s.setName);
  const setSex = useAthleteStore((s) => s.setSex);
  const theme = useAthleteStore((s) => s.theme);
  const setTheme = useAthleteStore((s) => s.setTheme);
  const remindersEnabled = useAthleteStore((s) => s.remindersEnabled);
  const setRemindersEnabled = useAthleteStore((s) => s.setRemindersEnabled);
  const soundsEnabled = useAthleteStore((s) => s.soundsEnabled);
  const setSoundsEnabled = useAthleteStore((s) => s.setSoundsEnabled);
  const setLastSplitReminderDay = useAthleteStore((s) => s.setLastSplitReminderDay);
  const setLastSkillReminderDay = useAthleteStore((s) => s.setLastSkillReminderDay);
  const resetAthlete = useAthleteStore((s) => s.reset);
  const resetProgress = useSessionStore((s) => s.resetProgress);
  const { requestConfirmation } = useSessionExitGuard();
  const [splitDraft, setSplitDraft] = useState(null);
  const [settingsScreen, setSettingsScreen] = useState(false);
  const [resetTapCount, setResetTapCount] = useState(0);
  const [showResetDialog, setShowResetDialog] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(athleteName);
  const [nameError, setNameError] = useState("");
  const [reminderStatus, setReminderStatus] = useState("");
  const [exportStatus, setExportStatus] = useState("");

  const visible = useVisibleSession();
  const hydrated = visible.hydrated;
  const sets = visible.sets;
  const progressionOptions = useMemo(
    () => ({ resetAt: visible.resetAt }),
    [visible.resetAt],
  );

  const activityCollections = useMemo(
    () => ({
      sets,
      skillSets: visible.skillSets,
      runs: visible.runs,
      workouts: visible.workouts,
    }),
    [sets, visible.skillSets, visible.runs, visible.workouts],
  );
  const sessions = useMemo(
    () =>
      sessionDayCount(
        activityCollections.sets,
        activityCollections.skillSets,
        activityCollections.runs,
        activityCollections.workouts,
      ),
    [activityCollections],
  );
  const streak = useMemo(
    () =>
      dayStreak(
        activityCollections,
        new Date(),
        [],
        [],
        [],
        (date) => getScheduleForDate(trainingSplit, date),
      ),
    [activityCollections, trainingSplit],
  );
  const recentWorkouts = useMemo(
    () =>
      [...visible.workouts]
        .sort((a, b) => String(b?.completedAt ?? b?.createdAt ?? "").localeCompare(String(a?.completedAt ?? a?.createdAt ?? "")))
        .slice(0, 5),
    [visible.workouts],
  );

  const heat = useMemo(() => {
    const tiers = {};
    const since = {};
    for (const id of BRANCH_ORDER) {
      since[id] = daysSinceBranchTrained(sets, id);
      tiers[id] = heatTier(since[id]);
    }
    return { tiers, since };
  }, [sets]);

  const memberSince = onboardedAt
    ? new Date(onboardedAt).toLocaleDateString(undefined, {
        month: "long",
        year: "numeric",
      })
    : null;

  function downloadMyData() {
    if (
      typeof window === "undefined" ||
      typeof Blob === "undefined" ||
      typeof URL.createObjectURL !== "function"
    ) {
      setExportStatus("This browser cannot prepare a local data download.");
      return;
    }

    const snapshot = createDataExport({
      profile: {
        name: athleteName,
        sex: athleteSex,
        goal: useAthleteStore.getState().goal,
        trainingSplit,
        theme,
        onboardedAt,
        soundsEnabled,
        remindersEnabled,
      },
      session: useSessionStore.getState(),
    });
    let url = null;
    try {
      const blob = new Blob([serializeDataExport(snapshot)], { type: "application/json" });
      url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `caliixte-data-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setExportStatus("Your data export has been prepared.");
    } catch {
      setExportStatus("This browser could not prepare a local data download.");
    } finally {
      if (url) {
        window.setTimeout(() => URL.revokeObjectURL(url), 0);
      }
    }
  }

  const stats = [
    {
      label: sets.length === 1 ? "Set logged" : "Sets logged",
      value: sets.length,
    },
    { label: sessions === 1 ? "Session" : "Sessions", value: sessions },
    { label: "Day streak", value: streak },
  ];

  if (settingsScreen) {
    return (
      <main className="mx-auto min-h-dvh max-w-lg px-5 pb-32 pt-[calc(1.5rem+env(safe-area-inset-top))]">
        <header className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => {
              setSettingsScreen(false);
              setResetTapCount(0);
            }}
            aria-label="Back to Profile"
            className="rounded-full border border-[#2a2000] px-3 py-2 text-sm font-semibold text-[#D4AF37]"
          >
            ‹ Back
          </button>
          <h1 className="text-2xl font-bold text-white">Settings</h1>
        </header>

        <section className="mt-6 rounded-2xl border border-[#2a2000] bg-[#0d0900] p-4">
          <h2 className="text-sm font-semibold text-white">Appearance</h2>
          <p className="mt-1 text-xs text-[#8a7040]">
            Choose your display theme.
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {["dark", "light"].map((mode) => {
              const active = theme === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setTheme(mode)}
                  className={`rounded-xl border px-3 py-3 text-sm font-medium capitalize transition-colors ${
                    active
                      ? "border-[#D4AF37] bg-[#1a1400] text-[#D4AF37]"
                      : "border-[#2a2000] text-[#b8a060] active:bg-[#1a1400]"
                  }`}
                >
                  {mode === "dark" ? "◐ Dark" : "☼ Light"}
                </button>
              );
            })}
          </div>
        </section>

        <section className="mt-6 rounded-2xl border border-[#2a2000] bg-[#0d0900] p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-white">Sounds</h2>
              <p className="mt-1 text-xs leading-relaxed text-[#8a7040]">
                Button feedback, workout cues, countdowns, and celebrations.
              </p>
            </div>
            <button
              type="button"
              aria-pressed={soundsEnabled !== false}
              onClick={() => setSoundsEnabled(soundsEnabled === false)}
              className={`shrink-0 rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${
                soundsEnabled !== false
                  ? "border-[#D4AF37] bg-[#1a1400] text-[#D4AF37]"
                  : "border-[#2a2000] text-[#b8a060] active:bg-[#1a1400]"
              }`}
            >
              {soundsEnabled !== false ? "On" : "Off"}
            </button>
          </div>
        </section>

        <section className="mt-6 rounded-2xl border border-[#2a2000] bg-[#0d0900] p-4">
          <h2 className="text-sm font-semibold text-white">Body form</h2>
          <p className="mt-1 text-xs text-[#8a7040]">
            Chooses the figure shown on your progress heatmap. You can change this anytime.
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {[
              { value: "male", label: "Male" },
              { value: "female", label: "Female" },
            ].map((option) => {
              const active = athleteSex === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSex(option.value)}
                  className={`rounded-xl border px-3 py-3 text-sm font-semibold transition-colors ${
                    active
                      ? "border-[#D4AF37] bg-[#1a1400] text-[#D4AF37]"
                      : "border-[#2a2000] text-[#b8a060] active:bg-[#1a1400]"
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </section>

        <section className="mt-6 rounded-2xl border border-[#2a2000] bg-[#0d0900] p-4">
          <h2 className="text-sm font-semibold text-white">Reminders</h2>
          <p className="mt-1 text-xs leading-relaxed text-[#8a7040]">
            Enable gentle, non-time-sensitive reminders. If you leave the app with a workout session still in progress, you can get a single reminder later so you don’t forget to finish it. Daily scheduled reminders will be added with backend support. On iPhone, install the app to Home Screen and allow notifications for best results.
          </p>
          <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-[#2a2000] bg-[#0a0700] p-3">
            <div>
              <p className="text-sm font-medium text-white">Enable reminders</p>
              <p className="mt-0.5 text-xs text-[#8a7040]">
                No daily/time-sensitive notification stacks. Currently used only for contextual reminders (e.g. unfinished active session).
              </p>
            </div>
            <button
              type="button"
              aria-pressed={remindersEnabled}
              onClick={async () => {
                if (remindersEnabled) {
                  setRemindersEnabled(false);
                  setReminderStatus("Reminders turned off.");
                  return;
                }
                if (!notificationsSupported()) {
                  setReminderStatus("Notifications are not supported on this device/browser.");
                  return;
                }
                await registerReminderServiceWorker();
                const permission = await ensureNotificationPermission();
                if (permission === "granted") {
                  setLastSplitReminderDay(null);
                  setLastSkillReminderDay(null);
                  setRemindersEnabled(true);
                  setReminderStatus("Reminders enabled. You'll only receive gentle contextual reminders (no daily stacks).");
                } else if (permission === "denied") {
                  setRemindersEnabled(false);
                  setReminderStatus("Notification permission was denied. Enable it in your device/browser settings to receive reminders.");
                } else {
                  setReminderStatus("Notification permission was not granted.");
                }
              }}
              className={`rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${
                remindersEnabled
                  ? "border-[#D4AF37] bg-[#1a1400] text-[#D4AF37]"
                  : "border-[#2a2000] text-[#b8a060] active:bg-[#1a1400]"
              }`}
            >
              {remindersEnabled ? "On" : "Off"}
            </button>
          </div>
          {reminderStatus && (
            <p className="mt-3 rounded-xl border border-[#2a2000] bg-[#0a0700] px-3 py-2 text-xs leading-relaxed text-[#b8a060]">
              {reminderStatus}
            </p>
          )}
        </section>

        <section className="mt-6 rounded-2xl border border-[#2a2000] bg-[#0d0900] p-4">
          <h2 className="text-sm font-semibold text-white">Your data</h2>
          <p className="mt-1 text-xs leading-relaxed text-[#8a7040]">
            Download a JSON snapshot of your profile and training records, including archived and tombstoned records.
          </p>
          <button
            type="button"
            onClick={downloadMyData}
            disabled={!hydrated}
            className="mt-3 min-h-12 w-full rounded-xl border border-[#3d3000] px-4 py-3 text-sm font-semibold text-[#D4AF37] transition active:bg-[#1a1400] disabled:cursor-not-allowed disabled:opacity-40"
          >
            Download my data
          </button>
          {exportStatus && (
            <p role="status" className="mt-3 rounded-xl border border-[#2a2000] bg-[#0a0700] px-3 py-2 text-xs leading-relaxed text-[#b8a060]">
              {exportStatus}
            </p>
          )}
        </section>

        <section className="mt-6 rounded-2xl border border-rose-700/60 bg-rose-950/20 p-4">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-rose-300">
            Danger zone
          </p>
          <p className="mt-2 text-sm leading-relaxed text-[#b8a060]">
            Archive your current training history and start a fresh log. Your
            profile and settings stay.
          </p>
          <button
            type="button"
            onClick={() => {
              setResetTapCount(0);
              setShowResetDialog(true);
            }}
            className="mt-4 min-h-12 w-full rounded-xl border border-rose-500/70 bg-rose-950 px-4 py-3 text-sm font-bold text-rose-100 transition active:bg-rose-900"
          >
            Reset all progress
          </button>
        </section>

        {showResetDialog && (
          <div className="fixed inset-0 z-100 flex items-center justify-center bg-black/80 p-4 pb-[calc(var(--keyboard-reserve)+1rem)]">
            <section
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="reset-progress-title"
              aria-describedby="reset-progress-description"
              className="max-h-[calc(100svh-var(--keyboard-reserve)-2rem)] w-full max-w-lg overflow-y-auto rounded-2xl border border-rose-700/70 bg-[#0d0900] p-4 shadow-2xl"
            >
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-rose-300">
                Danger zone
              </p>
              <h2
                id="reset-progress-title"
                className="mt-1.5 text-xl font-semibold text-white"
              >
                Reset all progress?
              </h2>
              <p
                id="reset-progress-description"
                className="mt-1.5 text-xs leading-relaxed text-[#b8a060]"
              >
                Your current sets, workouts, skill practice, and fitness
                sessions will be archived and hidden from your stats and
                progress. You will start a fresh log with phases at the
                beginning. Your profile and settings stay.
              </p>
              <div className="mt-4">
                <p className="text-xs leading-relaxed text-[#b8a060]">
                  Tap “Reset all progress” twice to confirm.
                </p>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowResetDialog(false);
                      setResetTapCount(0);
                    }}
                    className="min-h-12 rounded-xl border border-[#3d3000] px-4 py-3 text-sm font-semibold text-[#b8a060]"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={!hydrated}
                    onClick={() => {
                      if (!resetTapCount) {
                        setResetTapCount(1);
                        return;
                      }
                      resetProgress();
                      setResetTapCount(0);
                      setShowResetDialog(false);
                      setSettingsScreen(false);
                    }}
                    className="min-h-12 rounded-xl border border-rose-500/70 bg-rose-950 px-3 py-3 text-sm font-bold text-rose-100 transition disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {resetTapCount ? "Tap again to reset" : "Reset all progress"}
                  </button>
                </div>
              </div>
            </section>
          </div>
        )}

        {process.env.NODE_ENV === "development" && (
          <section className="mt-6 rounded-2xl border border-[#2a2000] bg-[#0d0900] p-4">
            <p className="text-xs font-bold uppercase tracking-widest text-[#8a7040]">
              Developer tools
            </p>
            <h2 className="mt-2 text-lg font-semibold text-white">
              Reset athlete profile
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#b8a060]">
              Clear the local athlete profile and return to onboarding. Workout,
              skill, and fitness history will remain unchanged.
            </p>
            <button
              type="button"
              onClick={() =>
                requestConfirmation({
                  eyebrow: "Developer tools",
                  title: "Return to onboarding?",
                  message:
                    "The local athlete profile will be reset. Workout, skill, and fitness history will remain unchanged.",
                  confirmLabel: "Back to onboarding",
                  cancelLabel: "Cancel",
                  onConfirm: () => {
                    resetAthlete();
                    setResetTapCount(0);
                    router.replace("/onboarding");
                  },
                })
              }
              className="mt-4 min-h-12 w-full rounded-xl border border-[#3d3000] px-4 py-3 text-sm font-semibold text-[#b8a060] transition active:bg-[#1a1400]"
            >
              Back to onboarding
            </button>
          </section>
        )}
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-lg px-5 pb-32 pt-[calc(1.5rem+env(safe-area-inset-top))]">
      <header className="flex items-center justify-between">
        <BrandMark size={40} />
        <h1 className="text-lg font-semibold text-white">Profile</h1>
        <button
          type="button"
          aria-label="Settings"
          onClick={() => setSettingsScreen(true)}
          className="flex h-10 w-10 items-center justify-center rounded-full border border-[#2a2000] bg-[#0d0900] text-[#b8a060] transition-colors active:bg-[#1a1400]"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-5 w-5"
          >
            <path d="M4 21v-7m0-4V3m8 18v-9m0-4V3m8 18v-5m0-4V3" />
            <path d="M2 14h4m4-6h4m4 8h4" />
          </svg>
        </button>
      </header>

      {/* Identity card */}
      <section className="mt-6 flex items-center gap-4 rounded-2xl border border-[#2a2000] bg-[#0d0900] p-4">
        <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-[#D4AF37]/40 bg-[#1a1400] text-xl font-bold text-[#D4AF37] shadow-[0_0_20px_rgba(212,175,55,0.15)]">
          {initialsOf(athleteName)}
        </span>
        <div className="min-w-0 flex-1">
          {editingName ? (
            <form
              className="min-w-0"
              onSubmit={(event) => {
                event.preventDefault();
                const result = setAthleteName(nameDraft);
                if (!result.ok) {
                  setNameError(result.message);
                  return;
                }
                setNameError("");
                setEditingName(false);
              }}
            >
              <div className="flex items-center gap-2">
                <label className="sr-only" htmlFor="athlete-name">
                  Your name
                </label>
                <input
                  id="athlete-name"
                  autoFocus
                  maxLength={NAME_MAX_LENGTH}
                  value={nameDraft}
                  aria-invalid={Boolean(nameError)}
                  aria-describedby={nameError ? "profile-name-error" : undefined}
                  onChange={(event) => {
                    setNameDraft(event.target.value);
                    if (nameError) setNameError("");
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Escape") {
                      setNameDraft(athleteName);
                      setNameError("");
                      setEditingName(false);
                    }
                  }}
                  className={`min-w-0 flex-1 rounded-lg border bg-[#1a1400] px-2 py-1.5 text-base text-white focus:outline-none ${
                    nameError
                      ? "border-rose-500/70 focus:border-rose-400"
                      : "border-[#3d3000] focus:border-[#D4AF37]"
                  }`}
                />
                <button
                  type="submit"
                  disabled={!nameDraft.trim()}
                  className="rounded-lg bg-[#D4AF37] px-3 py-2 text-xs font-semibold text-black disabled:opacity-40"
                >
                  Save
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setNameDraft(athleteName);
                    setNameError("");
                    setEditingName(false);
                  }}
                  className="rounded-lg px-2 py-2 text-xs font-semibold text-[#b8a060]"
                >
                  Cancel
                </button>
              </div>
              {nameError && (
                <p
                  id="profile-name-error"
                  role="alert"
                  className="mt-2 rounded-lg border border-rose-700/50 bg-rose-950/30 px-3 py-2 text-xs text-rose-200"
                >
                  {nameError}
                </p>
              )}
            </form>
          ) : (
            <div className="flex items-center gap-2">
              <p className="truncate text-lg font-semibold text-white">
                {athleteName || "Athlete"}
              </p>
              <button
                type="button"
                aria-label="Edit name"
                onClick={() => {
                  setNameDraft(athleteName);
                  setEditingName(true);
                }}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#b8a060] transition-colors active:bg-[#1a1400]"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-4 w-4"
                >
                  <path d="m15 5 4 4M4 20l4-.8L19.3 7.9a2.1 2.1 0 0 0-3-3L5 16.2 4 20Z" />
                </svg>
              </button>
            </div>
          )}
          {goalLabel && (
            <p className="truncate text-sm text-[#D4AF37]">
              <span aria-hidden="true">✦</span> {goalLabel}
            </p>
          )}
          {memberSince && (
            <p className="mt-0.5 text-xs text-[#8a7040]">
              Training since {memberSince}
            </p>
          )}
        </div>
      </section>

      {/* Stat pills */}
      <section className="mt-4 grid grid-cols-3 gap-2">
        {stats.map((s) => (
          <div
            key={s.label}
            className="rounded-xl border border-[#2a2000] bg-[#0d0900] px-3 py-2.5 text-center"
          >
            <p className="text-lg font-bold text-white">{s.value}</p>
            <p className="text-[10px] font-semibold uppercase tracking-widest text-[#8a7040]">
              {s.label}
            </p>
          </div>
        ))}
      </section>

      <Link
        href="/progression"
        className="mt-3 inline-flex min-h-11 items-center text-sm font-semibold text-[#D4AF37] underline decoration-[#D4AF37]/40 underline-offset-4"
      >
        How progression works →
      </Link>

      {/* Personal heatmap */}
      <section className="mt-6 rounded-2xl border border-[#2a2000] bg-[#0d0900] p-4">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#8a7040]">
          Personal Heatmap
        </p>
        <div className="mt-4">
          <BodyHeatmap tiers={heat.tiers} sex={athleteSex} />
        </div>
      </section>

      {/* Weekly training split */}
      <section className="mt-6 rounded-2xl border border-[#2a2000] bg-[#0d0900] p-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-[#8a7040]">
              Weekly split
            </p>
            <p className="mt-1 text-xs text-[#5a4a20]">
              Up to two strength areas can be scheduled per day.
            </p>
          </div>
          {!splitDraft && (
            <button
              type="button"
              onClick={() => setSplitDraft(cloneTrainingSplit(trainingSplit))}
              className="shrink-0 rounded-lg border border-[#3d3000] px-3 py-2 text-xs font-semibold text-[#D4AF37] active:bg-[#1a1400]"
            >
              Edit
            </button>
          )}
        </div>

        {splitDraft ? (
          <>
            <div className="mt-4 max-h-[55dvh] overflow-y-auto pr-1">
              <TrainingSplitEditor
                value={splitDraft}
                onChange={setSplitDraft}
              />
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setSplitDraft(null)}
                className="rounded-xl border border-[#3d3000] py-3 text-sm font-semibold text-[#b8a060] active:bg-[#1a1400]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setTrainingSplit(splitDraft);
                  setSplitDraft(null);
                }}
                className="rounded-xl bg-[#D4AF37] py-3 text-sm font-semibold text-black active:brightness-90"
              >
                Save split
              </button>
            </div>
          </>
        ) : (
          <ul className="mt-3 divide-y divide-[#2a2000]">
            {WEEK_DAYS.map((day) => {
              const assignment = trainingSplit?.[day.id];
              const branches = Array.isArray(assignment)
                ? assignment.map((id) => BRANCHES[id]?.name).filter(Boolean)
                : [];
              return (
                <li
                  key={day.id}
                  className="flex items-center justify-between gap-3 py-2"
                >
                  <span className="text-sm text-white">{day.label}</span>
                  <span className="text-right text-sm text-[#b8a060]">
                    {branches.length ? branches.join(" + ") : "Rest"}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Strength snapshot */}
      <section className="mt-6 rounded-2xl border border-[#2a2000] bg-[#0d0900] p-4">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#8a7040]">
          Strength
        </p>
        <ul className="mt-2 divide-y divide-[#2a2000]">
          {BRANCH_ORDER.map((id) => {
            const active = branchHasActivity(sets, id);
            const focus = effectiveFocus(
              sets,
              visible.focusEvents,
              id,
              progressionOptions,
            );
            const flags = focusFlags(
              sets,
              visible.focusEvents,
              id,
              progressionOptions,
            );
            const phase = focus.phase;
            const benchmark = getBenchmark(id, phase);
            const days = heat.since[id];
            return (
              <li
                key={id}
                data-profile-focus={id}
                data-focus-phase={phase}
                className="flex items-center justify-between gap-3 py-3"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-white">
                    {BRANCHES[id]?.name ?? id}
                  </p>
                  <p className="truncate text-xs text-[#8a7040]">
                    {active || phase > 1
                      ? `Phase ${phase} — ${PHASE_LABELS[phase] ?? "Training"}${flags.retraining ? " · Retraining" : ""} · ${benchmark?.name ?? "Benchmark not set"}`
                      : "Not started"}
                  </p>
                </div>
                <span
                  className={`shrink-0 text-xs font-semibold ${
                    days === 0 ? "text-[#D4AF37]" : "text-[#8a7040]"
                  }`}
                >
                  {days === null
                    ? "—"
                    : days === 0
                      ? "Today"
                      : days === 1
                        ? "Yesterday"
                        : days < 7
                          ? `${days}d ago`
                          : `${Math.floor(days / 7)}w ago`}
                </span>
              </li>
            );
          })}
        </ul>
      </section>

      <section
        className="mt-6 rounded-2xl border border-[#2a2000] bg-[#0d0900] p-4"
        aria-label="Recent completed workouts"
      >
        <h2 className="text-xs font-semibold uppercase tracking-widest text-[#8a7040]">
          Recent workouts
        </h2>
        <p className="mt-1 text-xs text-[#8a7040]">
          Saved workout notes appear with each completed session.
        </p>
        {recentWorkouts.length ? (
          <ul className="mt-3 divide-y divide-[#2a2000]">
            {recentWorkouts.map((workout) => (
              <li key={workout.id} className="py-3">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="font-semibold text-white">
                    {BRANCHES[workout.branchId]?.name ?? workout.branchId} · Phase {workout.phase}
                  </p>
                  <time className="shrink-0 text-xs text-[#8a7040]" dateTime={workout.completedAt}>
                    {new Date(workout.completedAt).toLocaleDateString()}
                  </time>
                </div>
                <p className="mt-1 text-xs text-[#8a7040]">
                  {workout.setCount} {workout.setCount === 1 ? "set" : "sets"} logged
                </p>
                {workout.notes ? (
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-[#b8a060]">
                    {workout.notes}
                  </p>
                ) : (
                  <p className="mt-2 text-xs italic text-[#8a7040]">No notes added.</p>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 rounded-xl border border-[#2a2000] bg-[#0a0700] p-3 text-sm text-[#8a7040]">
            Completed workouts and notes will appear here.
          </p>
        )}
      </section>
    </main>
  );
}
