"use client";

// Install-first gate. Caliixte asks first-time browser visitors to install the
// PWA before onboarding, mirroring Ceiling's first-visit welcome screen.
//
// The app is local-only today. When accounts arrive, this gate stays before
// auth: install (or choose the web) -> create account -> normal onboarding.

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { APP_NAME, APP_TAGLINE } from "@/config";
import BrandMark from "@/components/BrandMark";
import {
  getInstallGuidance,
  getInstallPlatform,
  INSTALL_CHOICE_KEY,
  INSTALL_CHOICE_WEB,
  shouldShowInstallGate,
} from "@/lib/install";
import { useAthleteStore, useAthleteHydrated } from "@/store/useAthleteStore";

const HYDRATION_TIMEOUT_MS = 1500;

// Capture beforeinstallprompt at module scope, before React effects mount.
// Keeping a single deferred event is required by the browser: once prompted,
// that event cannot be reused. A fresh event is needed for another attempt.
let deferredPromptEvent = null;
let appInstalledSignal = false;
const SERVER_PROMPT = { event: null, installed: false };
let promptSnapshot = SERVER_PROMPT;
const promptSubscribers = new Set();

function emitPromptChange() {
  promptSnapshot = {
    event: deferredPromptEvent,
    installed: appInstalledSignal,
  };
  for (const subscriber of promptSubscribers) subscriber();
}

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredPromptEvent = event;
    emitPromptChange();
  });
  window.addEventListener("appinstalled", () => {
    deferredPromptEvent = null;
    appInstalledSignal = true;
    emitPromptChange();
  });
}

function subscribeToPrompt(subscriber) {
  promptSubscribers.add(subscriber);
  return () => {
    promptSubscribers.delete(subscriber);
  };
}

function snapshotPrompt() {
  return promptSnapshot;
}

function getServerPromptSnapshot() {
  return SERVER_PROMPT;
}

function consumePrompt(event) {
  if (deferredPromptEvent === event) {
    deferredPromptEvent = null;
    emitPromptChange();
  }
}

function readInstallChoice() {
  try {
    return window.localStorage.getItem(INSTALL_CHOICE_KEY);
  } catch {
    return null;
  }
}

function writeInstallChoice() {
  try {
    window.localStorage.setItem(INSTALL_CHOICE_KEY, INSTALL_CHOICE_WEB);
  } catch {
    // Storage can be unavailable. The in-memory choice still lets the athlete
    // continue for this session; OnboardingGate shows its storage notice.
  }
}

function detectStandalone() {
  if (typeof navigator !== "undefined" && navigator.standalone === true) {
    return true;
  }
  return (
    typeof window.matchMedia === "function" &&
    window.matchMedia("(display-mode: standalone)").matches
  );
}

function detectPlatform() {
  if (typeof navigator === "undefined") return "other";
  return getInstallPlatform({
    userAgent: navigator.userAgent,
    platform: navigator.platform,
    maxTouchPoints: navigator.maxTouchPoints,
  });
}

const SERVER_ENV = Object.freeze({
  mounted: false,
  standalone: false,
  choice: null,
  platform: "other",
});
let clientEnv = null;

function getClientEnv() {
  if (typeof window === "undefined") return SERVER_ENV;
  if (!clientEnv) {
    clientEnv = {
      mounted: true,
      standalone: detectStandalone(),
      choice: readInstallChoice(),
      platform: detectPlatform(),
    };
  }
  return clientEnv;
}

function getServerEnv() {
  return SERVER_ENV;
}

function subscribeToEnv() {
  return () => {};
}

export default function InstallGate({ children }) {
  const hydrated = useAthleteHydrated();
  const onboardedAt = useAthleteStore((state) => state.onboardedAt);
  const name = useAthleteStore((state) => state.name);
  const sex = useAthleteStore((state) => state.sex);
  const goal = useAthleteStore((state) => state.goal);

  const env = useSyncExternalStore(subscribeToEnv, getClientEnv, getServerEnv);
  const browserInstall = useSyncExternalStore(
    subscribeToPrompt,
    snapshotPrompt,
    getServerPromptSnapshot,
  );
  const [webChosen, setWebChosen] = useState(false);
  const [hydrationTimedOut, setHydrationTimedOut] = useState(false);
  const [acceptedPrompt, setAcceptedPrompt] = useState(false);
  const [promptState, setPromptState] = useState("idle");
  const autoAttemptedRef = useRef(false);

  const ready = env.mounted && (hydrated || hydrationTimedOut);
  const choice = webChosen ? INSTALL_CHOICE_WEB : env.choice;
  const athlete = { onboardedAt, name, sex, goal };
  const showGate = ready && shouldShowInstallGate({
    standalone: env.standalone,
    choice,
    athlete,
  });

  useEffect(() => {
    if (hydrated) return undefined;
    const timer = window.setTimeout(
      () => setHydrationTimedOut(true),
      HYDRATION_TIMEOUT_MS,
    );
    return () => window.clearTimeout(timer);
  }, [hydrated]);

  const installEvent = browserInstall.event;
  const isInstalled = acceptedPrompt || browserInstall.installed;

  // Best-effort automatic install request. Some Chromium builds allow prompt()
  // to open automatically; others reject with NotAllowedError until the user
  // taps. Either way this runs once per visit, never in a loop, and a rejected
  // auto attempt leaves the captured event ready for the Install button.
  useEffect(() => {
    if (!showGate || isInstalled || !installEvent || autoAttemptedRef.current) {
      return undefined;
    }
    autoAttemptedRef.current = true;
    let active = true;

    async function requestInstall() {
      setPromptState("prompting");
      try {
        await installEvent.prompt();
        const choiceResult = await installEvent.userChoice;
        if (!active) return;
        consumePrompt(installEvent);
        if (choiceResult?.outcome === "accepted") {
          setAcceptedPrompt(true);
          setPromptState("accepted");
        } else {
          setPromptState("dismissed");
        }
      } catch (error) {
        if (!active) return;
        if (error?.name === "NotAllowedError") {
          // Browser requires a tap: keep the event for the Install button.
          setPromptState("needs-gesture");
        } else {
          consumePrompt(installEvent);
          setPromptState("unavailable");
        }
      }
    }

    requestInstall();
    return () => {
      active = false;
    };
  }, [showGate, isInstalled, installEvent]);

  if (!showGate) return hydrated || hydrationTimedOut ? children : null;

  const guidance = getInstallGuidance(env.platform, APP_NAME);
  const canPrompt =
    !isInstalled && Boolean(installEvent) && promptState !== "dismissed";

  async function handleInstallClick() {
    const event = deferredPromptEvent;
    if (!event || promptState === "prompting") return;
    setPromptState("prompting");
    try {
      await event.prompt();
      const choiceResult = await event.userChoice;
      consumePrompt(event);
      if (choiceResult?.outcome === "accepted") {
        setAcceptedPrompt(true);
        setPromptState("accepted");
      } else {
        setPromptState("dismissed");
      }
    } catch (error) {
      if (error?.name === "NotAllowedError") {
        setPromptState("needs-gesture");
      } else {
        consumePrompt(event);
        setPromptState("unavailable");
      }
    }
  }

  function useOnWebInstead() {
    writeInstallChoice();
    setWebChosen(true);
  }

  return (
    <main className="relative isolate flex min-h-svh flex-col overflow-y-auto overflow-x-hidden bg-[#070809] px-6 pb-[calc(2rem+env(safe-area-inset-bottom))] pt-[calc(2.25rem+env(safe-area-inset-top))]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          backgroundImage:
            "radial-gradient(ellipse at 50% 0%, rgb(212 175 55 / 16%), transparent 58%), linear-gradient(180deg, #070809 0%, #0b0c0e 55%, #111214 100%)",
        }}
      />
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-4">
        {isInstalled ? (
          <section
            role="status"
            className="relative isolate overflow-hidden rounded-3xl border border-[#3d3000] bg-[#0d0900] p-6 text-center shadow-[0_16px_48px_rgba(0,0,0,0.32)]"
          >
            <div
              className="absolute inset-0 -z-10 opacity-25"
              style={{
                backgroundImage:
                  "linear-gradient(180deg, rgb(7 8 9 / 30%), rgb(7 8 9 / 70%)), url('/images/greek-statue-back.png')",
                backgroundPosition: "center 60%",
                backgroundSize: "cover",
              }}
            />
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full border border-[#D4AF37] text-3xl text-[#D4AF37] shadow-[0_0_36px_rgba(212,175,55,0.3)]">
              ✓
            </div>
            <p className="mt-6 text-xs font-bold uppercase tracking-[0.3em] text-[#D4AF37]">
              Installed
            </p>
            <h1 className="mt-3 text-3xl font-bold leading-tight text-white">
              {APP_NAME} is ready.
            </h1>
            <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-[#b8a060]">
              Open {APP_NAME} from your Home Screen, apps list or desktop to
              begin. Your training is stored on this device inside the
              installed app, so start from the new icon.
            </p>
            <p className="mt-4 text-xs leading-relaxed text-[#8a7040]">
              You can close this browser tab and leave it in your browser. It
              won’t share progress with the installed app.
            </p>
          </section>
        ) : (
          <>
            <header className="text-center">
              <div className="flex items-center justify-center gap-3">
                <BrandMark size={56} />
                <span className="font-display text-sm font-semibold uppercase tracking-[0.24em] text-[#D4AF37]">
                  {APP_NAME}
                </span>
              </div>
              <p className="mt-7 text-xs font-bold uppercase tracking-[0.28em] text-[#D4AF37]">
                Welcome to {APP_NAME}
              </p>
              <h1 className="mt-3 text-4xl font-bold leading-tight text-white">
                Your next chapter starts now.
              </h1>
              <p className="mx-auto mt-4 max-w-sm text-sm leading-relaxed text-[#b8a060]">
                {APP_TAGLINE} Install {APP_NAME} for a focused, full-screen
                training experience you can open straight from your Home
                Screen or desktop.
              </p>
            </header>

            {canPrompt && (
              <button
                type="button"
                onClick={handleInstallClick}
                disabled={promptState === "prompting"}
                className="mt-7 min-h-13 w-full rounded-xl bg-[#D4AF37] px-4 py-3.5 text-center font-semibold text-black shadow-[0_0_24px_rgba(212,175,55,0.35)] transition active:scale-[0.98] disabled:cursor-wait disabled:bg-[#1a1400] disabled:text-[#b8a060] disabled:shadow-none"
              >
                {promptState === "prompting"
                  ? "Opening install dialog…"
                  : `Install ${APP_NAME}`}
              </button>
            )}

            <div
              id="install-steps"
              aria-live="polite"
              className={`${canPrompt ? "mt-4" : "mt-7"} rounded-2xl border border-[#2a2000] bg-[#0d0900] p-5 text-left`}
            >
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#D4AF37]">
                {guidance.title}
              </p>
              {promptState === "dismissed" && (
                <p className="mt-2 text-xs leading-relaxed text-[#b8a060]">
                  The install dialog was closed. You can still install with the
                  steps below.
                </p>
              )}
              <ol className="mt-3 space-y-2.5">
                {guidance.steps.map((instruction, index) => (
                  <li
                    key={instruction}
                    className="flex gap-3 text-sm leading-relaxed text-[#b8a060]"
                  >
                    <span
                      aria-hidden="true"
                      className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[#3d3000] text-[11px] font-semibold text-[#D4AF37]"
                    >
                      {index + 1}
                    </span>
                    <span>{instruction}</span>
                  </li>
                ))}
              </ol>
            </div>

            <button
              type="button"
              onClick={useOnWebInstead}
              className="mx-auto mt-6 rounded-lg px-3 py-2 text-xs font-medium text-[#8a7040] underline decoration-[#3d3000] underline-offset-4 transition-colors hover:text-[#b8a060] active:text-[#D4AF37]"
            >
              Use on the web instead
            </button>
            <p className="mx-auto mt-2 max-w-xs text-center text-[11px] leading-relaxed text-[#5a4a20]">
              Continue in this browser without installing. You can install{" "}
              {APP_NAME} later from your browser menu.
            </p>
          </>
        )}
        <noscript>
          <p className="mt-6 text-center text-sm text-[#b8a060]">
            JavaScript is needed to install or use {APP_NAME}.
          </p>
        </noscript>
      </div>
    </main>
  );
}
