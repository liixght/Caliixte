"use client";

// Sends first-time visitors to /onboarding; returning athletes pass straight through.
// Children are held back briefly until the persisted profile has hydrated so the
// Branch view does not flash before the redirect decision is made. If storage
// fails or hydration stalls, the app falls back to in-memory mode with a notice.

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAthleteStore, useAthleteHydrated } from "@/store/useAthleteStore";
import { useStorageIssue } from "@/lib/storage";

const HYDRATION_TIMEOUT_MS = 1500;

const STORAGE_MESSAGES = {
  unavailable:
    "Browser storage is unavailable here. Caliixte is running in memory for this session — closing this tab may lose unsaved changes.",
  quota:
    "Device storage is full. New updates stay in memory for this session and may not persist after closing.",
  corrupt:
    "Saved browser data could not be read cleanly. Running in memory for this session so your screen still works.",
};

export default function OnboardingGate({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const hydrated = useAthleteHydrated();
  const storageIssue = useStorageIssue();
  const [hydrationTimedOut, setHydrationTimedOut] = useState(false);
  const [dismissedNotice, setDismissedNotice] = useState(false);
  const onboardedAt = useAthleteStore((s) => s.onboardedAt);
  const theme = useAthleteStore((s) => s.theme);

  const ready = hydrated || hydrationTimedOut;
  const onOnboarding = pathname.startsWith("/onboarding");
  const needsRedirect = ready && !onboardedAt && !onOnboarding;

  useEffect(() => {
    if (hydrated) return undefined;
    const timer = window.setTimeout(() => {
      setHydrationTimedOut(true);
    }, HYDRATION_TIMEOUT_MS);
    return () => window.clearTimeout(timer);
  }, [hydrated]);

  useEffect(() => {
    document.documentElement.dataset.theme =
      theme === "light" ? "light" : "dark";
  }, [theme]);

  useEffect(() => {
    if (needsRedirect) router.replace("/onboarding");
  }, [needsRedirect, router]);

  if (!ready || needsRedirect) return null;

  const issueKey =
    storageIssue || (hydrationTimedOut && !hydrated ? "unavailable" : null);
  const noticeText = issueKey ? STORAGE_MESSAGES[issueKey] : null;

  return (
    <>
      {noticeText && !dismissedNotice && (
        <aside
          role="status"
          className="relative z-50 mx-auto max-w-lg px-4 pt-[calc(0.75rem+env(safe-area-inset-top))]"
        >
          <div className="flex items-start justify-between gap-3 rounded-2xl border border-amber-700/60 bg-amber-950/30 px-4 py-3 text-xs leading-relaxed text-[#b8a060]">
            <p>{noticeText}</p>
            <button
              type="button"
              onClick={() => setDismissedNotice(true)}
              aria-label="Dismiss storage notice"
              className="shrink-0 rounded-lg border border-[#3d3000] px-2 py-1 text-[11px] font-semibold text-[#D4AF37]"
            >
              OK
            </button>
          </div>
        </aside>
      )}
      {children}
    </>
  );
}
