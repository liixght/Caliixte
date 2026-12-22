"use client";

import { useEffect, useState } from "react";
import VideoPanel from "@/components/VideoPanel";
import { MuscleGroupStrip } from "@/components/MuscleGroupStrip";
import { useSessionExitGuard } from "@/components/SessionExitGuard";
import { asArray } from "@/lib/dataWarnings";
import { playActionSound } from "@/lib/sounds";

function formatClock(seconds) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

export default function SkillPracticeScreen({ path, step, onClose, onLog }) {
  const [metricInput, setMetricInput] = useState("");
  const [timerStartedAt, setTimerStartedAt] = useState(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const isHold = step.mode === "hold";
  const { registerSession, requestExit, completeSession } =
    useSessionExitGuard();

  useEffect(
    () =>
      registerSession({
        id: `skill-practice-${path.id}-${step.id}`,
        title: "Skill practice is unfinished",
        message:
          "Any timer value or unsubmitted input will be lost. Previously logged practice stays saved.",
        confirmLabel: "Leave practice",
      }),
    [path.id, registerSession, step.id],
  );

  useEffect(() => {
    if (timerStartedAt === null) return undefined;
    const update = () =>
      setElapsedSeconds(Math.floor((Date.now() - timerStartedAt) / 1000));
    update();
    const interval = setInterval(update, 250);
    const onVisible = () => {
      if (document.visibilityState === "visible") update();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [timerStartedAt]);

  function useTimerValue() {
    const elapsed = Math.max(
      1,
      Math.floor((Date.now() - timerStartedAt) / 1000),
    );
    setElapsedSeconds(elapsed);
    setMetricInput(String(elapsed));
    setTimerStartedAt(null);
  }

  function submitPractice(event) {
    event.preventDefault();
    const value = Number(metricInput);
    if (!Number.isInteger(value) || value < 1) return;

    playActionSound();
    onLog({
      reps: isHold ? null : value,
      holdSeconds: isHold ? value : null,
    });
    completeSession(onClose);
  }

  return (
    <div className="fixed inset-0 z-60 overflow-y-auto bg-[#050400] px-5 pb-[calc(var(--keyboard-reserve)+2rem+env(safe-area-inset-bottom))] pt-[calc(1.5rem+env(safe-area-inset-top))]">
      <main className="mx-auto max-w-lg">
        <header className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#D4AF37]">
              {path.name} · Skill practice
            </p>
            <p className="mt-1 text-xs text-[#8a7040]">
              Practice at your pace and log what you actually complete.
            </p>
          </div>
          <button
            type="button"
            aria-label="Close skill practice"
            onClick={() => requestExit(onClose)}
            className="rounded-full bg-[#1a1400] px-3 py-2 text-sm text-[#b8a060]"
          >
            ✕
          </button>
        </header>

        {/* Practice entry comes first so the field sits in the keyboard-safe
            top area; reference material follows below it. */}
        <form
          onSubmit={submitPractice}
          className="mt-4 rounded-2xl border border-[#2a2000] bg-[#0d0900] p-5"
        >
          {isHold && (
            <div className="mb-4 rounded-xl border border-[#2a2000] bg-[#0a0700] p-4 text-center">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#8a7040]">
                Count-up timer
              </p>
              <p
                aria-live="off"
                className="mt-2 text-4xl font-bold tabular-nums text-[#D4AF37]"
              >
                {formatClock(elapsedSeconds)}
              </p>
              {timerStartedAt === null ? (
                <button
                  type="button"
                  onClick={() => {
                    setElapsedSeconds(0);
                    setTimerStartedAt(Date.now());
                  }}
                  className="mt-3 rounded-lg border border-[#3d3000] px-4 py-2 text-sm font-semibold text-[#D4AF37] active:bg-[#1a1400]"
                >
                  {elapsedSeconds ? "Start timer again" : "Start timer"}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={useTimerValue}
                  className="mt-3 rounded-lg border border-[#3d3000] px-4 py-2 text-sm font-semibold text-[#D4AF37] active:bg-[#1a1400]"
                >
                  Use {formatClock(elapsedSeconds)}
                </button>
              )}
            </div>
          )}

          <label className="block">
            <span className="block text-xs font-semibold uppercase tracking-widest text-[#8a7040]">
              {isHold ? "Actual hold time · seconds" : "Actual reps completed"}
            </span>
            <input
              type="number"
              inputMode="numeric"
              enterKeyHint="done"
              min="1"
              step="1"
              required
              value={metricInput}
              onChange={(event) => setMetricInput(event.target.value)}
              placeholder={isHold ? "e.g. 12" : "e.g. 8"}
              className="mt-2 w-full rounded-xl border border-[#3d3000] bg-[#1a1400] px-3 py-3 text-lg text-white placeholder:text-[#5a4a20] focus:border-[#D4AF37] focus:outline-none"
            />
          </label>
          <button
            type="submit"
            disabled={
              !Number.isInteger(Number(metricInput)) || Number(metricInput) < 1
            }
            className="mt-4 w-full rounded-xl bg-[#D4AF37] py-3.5 font-semibold text-black disabled:opacity-40"
          >
            Log practice set
          </button>
        </form>

        <VideoPanel title={step.name} media={step.media} />

        <section className="mt-3 rounded-2xl border border-[#2a2000] bg-[#0d0900] p-5">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#8a7040]">
            {isHold ? "Hold practice" : "Rep practice"}
          </p>
          <h1 className="mt-2 text-2xl font-bold text-white">{step.name}</h1>
          <p className="mt-3 text-sm leading-relaxed text-[#b8a060]">
            {step.cue}
          </p>
          <MuscleGroupStrip muscles={step.muscles} className="mt-4" />
        </section>

        {asArray(step?.regressions).length > 0 && (
          <section className="mt-4 rounded-2xl border border-[#2a2000] bg-[#0d0900] p-5">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#8a7040]">
              Make it easier
            </p>
            <ul className="mt-3 space-y-2">
              {asArray(step.regressions).map((regression) => (
                <li
                  key={regression}
                  className="flex gap-2 text-sm leading-relaxed text-[#b8a060]"
                >
                  <span className="text-[#D4AF37]" aria-hidden="true">
                    ·
                  </span>
                  {regression}
                </li>
              ))}
            </ul>
          </section>
        )}

      </main>
    </div>
  );
}
