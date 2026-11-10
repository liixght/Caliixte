"use client";

import { useEffect, useRef } from "react";
import { useAthleteStore } from "@/store/useAthleteStore";
import { useHydrated, useSessionStore } from "@/store/useSessionStore";
import {
  notificationsSupported,
  registerReminderServiceWorker,
  showLocalNotification,
} from "@/lib/notifications";

const ACTIVE_SESSION_REMINDER_DELAY_MS = 15 * 60 * 1000; // 15 minutes

export default function ReminderManager() {
  const hydrated = useHydrated();
  const activeRun = useSessionStore((s) => s.activeRun);
  const remindersEnabled = useAthleteStore((s) => s.remindersEnabled);

  const timerRef = useRef(null);
  const notifiedSessionRef = useRef(null);

  useEffect(() => {
    registerReminderServiceWorker();
  }, []);

  useEffect(() => {
    const clearTimer = () => {
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };

    // NOTE (intentional): Daily/time-sensitive reminders (split/rest day, skill nudges)
    // are kept in helper/store code but DISABLED here until backend-backed scheduling
    // (e.g. Web Push + server cron/VAPID) exists. Without a server, "daily morning"
    // delivery would only run on app open/visibility checks and could feel weird or
    // produce stacked notifications when the app is opened later. Do not re-enable
    // automatic daily firing without a real scheduler; limit local notifications to
    // contextual, non-time-sensitive cases (e.g. unfinished active session) for now.
    if (!hydrated || !remindersEnabled) {
      clearTimer();
      return clearTimer;
    }
    if (!notificationsSupported() || Notification.permission !== "granted") {
      clearTimer();
      return clearTimer;
    }

    const sessionId = activeRun?.id || null;

    const maybeSchedule = () => {
      clearTimer();
      if (!sessionId) {
        notifiedSessionRef.current = null;
        return;
      }
      if (document.visibilityState !== "hidden") return;
      if (notifiedSessionRef.current === sessionId) return;

      timerRef.current = window.setTimeout(async () => {
        timerRef.current = null;
        // Only remind if the same session is still active and app is still in background.
        if (document.visibilityState !== "hidden") return;
        if (notifiedSessionRef.current === sessionId) return;
        const currentRun = useSessionStore.getState().activeRun;
        if (!currentRun || currentRun.id !== sessionId) return;

        const sent = await showLocalNotification("Session still in progress", {
          body: "You have an unfinished workout session. Return to the app when you're ready to continue or finish it.",
          tag: "active-session-reminder",
          renotify: false,
          data: { url: "/fitness/", kind: "active-session" },
        });
        if (sent) notifiedSessionRef.current = sessionId;
      }, ACTIVE_SESSION_REMINDER_DELAY_MS);
    };

    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        maybeSchedule();
      } else {
        clearTimer();
      }
    };

    // If a new session starts or session ends while hidden, reset state appropriately.
    if (!sessionId) notifiedSessionRef.current = null;
    if (sessionId && notifiedSessionRef.current && notifiedSessionRef.current !== sessionId) {
      notifiedSessionRef.current = null;
    }
    if (document.visibilityState === "hidden") maybeSchedule();

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", maybeSchedule);
    return () => {
      clearTimer();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", maybeSchedule);
    };
  }, [hydrated, remindersEnabled, activeRun?.id]);

  return null;
}
