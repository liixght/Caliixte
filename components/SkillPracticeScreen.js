"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import VideoPanel from "@/components/VideoPanel";
import { MuscleGroupStrip } from "@/components/MuscleGroupStrip";
import { useSessionExitGuard } from "@/components/SessionExitGuard";
import { asArray } from "@/lib/dataWarnings";
import { playActionSound } from "@/lib/sounds";

function formatClock(seconds) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

export default function SkillPracticeScreen({
  path,
  step,
  side = null,
  onSideChange,
  onClose,
  onLog,
}) {
  const [metricInput, setMetricInput] = useState("");
  const [isEnteringMetric, setIsEnteringMetric] = useState(false);
  const [restingFormHeight, setRestingFormHeight] = useState(null);
  const [timerStartedAt, setTimerStartedAt] = useState(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const scrollRef = useRef(null);
  const metricInputRef = useRef(null);
  const formSlotRef = useRef(null);
  const entryScrollTopRef = useRef(0);
  const isHold = step.mode === "hold";
  const perSide = step.perSide === true;
  const activeSide = perSide ? (side === "right" ? "right" : "left") : null;
  const sideLabel =
    activeSide === "right" ? "Right side" : activeSide === "left" ? "Left side" : null;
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

  // The same mounted form becomes a fixed entry panel while its slot stays
  // behind at the resting height. That keeps the demo and the cards below
  // still in place, with focus and the keyboard attached to the one field.
  useLayoutEffect(() => {
    if (!isEnteringMetric) return;
    if (scrollRef.current) {
      scrollRef.current.scrollTop = entryScrollTopRef.current;
    }
  }, [isEnteringMetric]);

  function beginMetricEntry() {
    if (isEnteringMetric) return;
    entryScrollTopRef.current = scrollRef.current?.scrollTop ?? 0;
    const height = formSlotRef.current?.getBoundingClientRect().height;
    if (height) setRestingFormHeight(height);
    setIsEnteringMetric(true);
  }

  function useTimerValue() {
    const elapsed = Math.max(
      1,
      Math.floor((Date.now() - timerStartedAt) / 1000),
    );
    setElapsedSeconds(elapsed);
    setMetricInput(String(elapsed));
    setTimerStartedAt(null);
  }

  function cancelMetricEntry() {
    metricInputRef.current?.blur();
    setMetricInput("");
    setIsEnteringMetric(false);
  }

  function submitPractice(event) {
    event.preventDefault();
    const value = Number(metricInput);
    if (!Number.isInteger(value) || value < 1) return;

    playActionSound();
    const metrics = {
      reps: isHold ? null : value,
      holdSeconds: isHold ? value : null,
    };
    if (perSide && activeSide !== "right") {
      onLog({ ...metrics, side: "left" });
      onSideChange?.("right");
      setMetricInput("");
      setIsEnteringMetric(false);
      setElapsedSeconds(0);
      setTimerStartedAt(null);
      return;
    }
    onLog({ ...metrics, side: activeSide });
    completeSession(onClose);
  }

  return (
    <div
      ref={scrollRef}
      className={`fixed inset-0 z-60 bg-[#050400] px-5 pb-[calc(var(--keyboard-reserve)+2rem+env(safe-area-inset-bottom))] pt-[calc(1.5rem+env(safe-area-inset-top))] ${
        isEnteringMetric ? "overflow-hidden" : "overflow-y-auto"
      }`}
    >
      <main className="mx-auto max-w-lg">
        <header
          inert={isEnteringMetric || undefined}
          aria-hidden={isEnteringMetric || undefined}
          className="flex items-center justify-between gap-3"
        >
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

        {/* The demo always leads in normal practice. Focusing the metric
            keeps this same form and field mounted, but lifts them into a
            fixed entry layer above the demo. The slot underneath retains the
            form's resting height, so nothing below moves to make room. */}
        <div className="mt-4 flex flex-col gap-4">
          <div
            inert={isEnteringMetric || undefined}
            aria-hidden={isEnteringMetric || undefined}
          >
            <VideoPanel title={step.name} media={step.media} />
          </div>

          <div
            ref={formSlotRef}
            data-form-slot="practice"
            style={
              isEnteringMetric && restingFormHeight !== null
                ? { height: `${restingFormHeight}px` }
                : undefined
            }
          >
            <div
              data-entry-overlay={isEnteringMetric ? "skill-metric" : undefined}
              role={isEnteringMetric ? "dialog" : undefined}
              aria-modal={isEnteringMetric ? "true" : undefined}
              aria-label={
                isEnteringMetric
                  ? isHold
                    ? "Log hold time"
                    : "Log reps completed"
                  : undefined
              }
              className={
                isEnteringMetric
                  ? "pointer-events-none fixed inset-x-0 top-0 bottom-[calc(var(--keyboard-reserve)+env(safe-area-inset-bottom))] z-[70] flex items-center justify-center px-5 pb-3 pt-[calc(0.75rem+env(safe-area-inset-top))]"
                  : undefined
              }
            >
              <form
                data-entry-panel={isEnteringMetric ? "skill-metric" : undefined}
                onSubmit={submitPractice}
                onKeyDown={(event) => {
                  if (isEnteringMetric && event.key === "Escape") {
                    event.preventDefault();
                    cancelMetricEntry();
                  }
                }}
                className={
                  isEnteringMetric
                    ? "pointer-events-auto w-full max-w-lg rounded-2xl border border-[#D4AF37]/60 bg-[#0d0900] p-4 shadow-[0_24px_64px_rgba(0,0,0,0.8)]"
                    : "rounded-2xl border border-[#2a2000] bg-[#0d0900] p-5"
                }
              >
                {perSide && activeSide === "right" && (
                  <p
                    role="status"
                    className="mb-3 rounded-xl border border-[#D4AF37]/50 bg-[#1a1400] px-3 py-2 text-sm font-semibold text-[#D4AF37]"
                  >
                    Left side logged. Now log your right side.
                  </p>
                )}
                {isHold &&
                  (isEnteringMetric ? (
                    <div className="mb-3 flex items-center justify-between gap-3 rounded-xl border border-[#2a2000] bg-[#0a0700] px-3 py-2">
                      <p className="text-xs font-semibold uppercase tracking-widest text-[#8a7040]">
                        Timer{" "}
                        <span className="ml-1 text-base font-bold tracking-normal tabular-nums text-[#D4AF37]">
                          {formatClock(elapsedSeconds)}
                        </span>
                      </p>
                      {timerStartedAt === null ? (
                        <button
                          type="button"
                          onClick={() => {
                            setElapsedSeconds(0);
                            setTimerStartedAt(Date.now());
                          }}
                          className="shrink-0 rounded-lg border border-[#3d3000] px-3 py-1.5 text-xs font-semibold text-[#D4AF37] active:bg-[#1a1400]"
                        >
                          {elapsedSeconds ? "Start again" : "Start timer"}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={useTimerValue}
                          className="shrink-0 rounded-lg border border-[#3d3000] px-3 py-1.5 text-xs font-semibold text-[#D4AF37] active:bg-[#1a1400]"
                        >
                          Use {formatClock(elapsedSeconds)}
                        </button>
                      )}
                    </div>
                  ) : (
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
                  ))}

                <label htmlFor="practice-metric" className="block">
                  <span
                    className={`block text-xs font-semibold uppercase tracking-widest ${
                      isEnteringMetric ? "text-[#D4AF37]" : "text-[#8a7040]"
                    }`}
                  >
                    {isHold ? "Actual hold time · seconds" : "Actual reps completed"}
                    {sideLabel ? ` · ${sideLabel}` : ""}
                  </span>
                  <input
                    ref={metricInputRef}
                    id="practice-metric"
                    type="number"
                    inputMode="numeric"
                    enterKeyHint="done"
                    min="1"
                    step="1"
                    required
                    value={metricInput}
                    onFocus={beginMetricEntry}
                    onChange={(event) => setMetricInput(event.target.value)}
                    placeholder={isHold ? "e.g. 12" : "e.g. 8"}
                    className="mt-2 w-full rounded-xl border border-[#3d3000] bg-[#1a1400] px-3 py-3 text-lg text-white placeholder:text-[#5a4a20] focus:border-[#D4AF37] focus:outline-none"
                  />
                </label>
                <div className={isEnteringMetric ? "mt-3 flex gap-2" : "mt-4"}>
                  {isEnteringMetric && (
                    <button
                      type="button"
                      onClick={cancelMetricEntry}
                      className="rounded-xl border border-[#3d3000] px-4 py-3 text-sm font-semibold text-[#b8a060] active:bg-[#1a1400]"
                    >
                      Cancel
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={
                      !Number.isInteger(Number(metricInput)) ||
                      Number(metricInput) < 1
                    }
                    className={`rounded-xl bg-[#D4AF37] font-semibold text-black disabled:opacity-40 ${
                      isEnteringMetric ? "flex-1 py-3" : "w-full py-3.5"
                    }`}
                  >
                    {sideLabel
                      ? `Log ${activeSide} side practice set`
                      : "Log practice set"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>

        <section
          inert={isEnteringMetric || undefined}
          aria-hidden={isEnteringMetric || undefined}
          className="mt-3 rounded-2xl border border-[#2a2000] bg-[#0d0900] p-5"
        >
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
          <section
            inert={isEnteringMetric || undefined}
            aria-hidden={isEnteringMetric || undefined}
            className="mt-4 rounded-2xl border border-[#2a2000] bg-[#0d0900] p-5"
          >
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

      {isEnteringMetric && (
        <div
          aria-hidden="true"
          data-entry-backdrop="skill-metric"
          onClick={cancelMetricEntry}
          className="fixed inset-0 z-[65] bg-black/65 backdrop-blur-[2px]"
        />
      )}
    </div>
  );
}
