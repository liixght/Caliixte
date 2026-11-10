"use client";

// Onboarding: app introduction -> name -> journey -> body -> optional goal ->
// training split -> device-specific install guidance.
// Local only (Zustand + localStorage). No auth.

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { APP_NAME, APP_TAGLINE } from "@/config";
import { GOAL_PRESETS } from "@/data/goals";
import { asArray } from "@/lib/dataWarnings";
import TrainingSplitEditor from "@/components/TrainingSplitEditor";
import BrandMark from "@/components/BrandMark";
import { cloneTrainingSplit } from "@/data/trainingSplit";
import { NAME_MAX_LENGTH } from "@/lib/moderation";
import { useAthleteStore } from "@/store/useAthleteStore";

const STEPS = ["pitch", "name", "journey", "body", "goal", "split", "install"];

const primaryBtn =
  "w-full rounded-xl bg-[#D4AF37] py-3.5 text-center font-semibold text-black shadow-[0_0_24px_rgba(212,175,55,0.35)] transition active:scale-[0.98] disabled:bg-[#1a1400] disabled:text-[#5a4a20] disabled:shadow-none";
const ghostBtn =
  "w-full rounded-xl py-3 text-center text-sm font-medium text-[#8a7040] active:text-[#D4AF37]";
const inputClass =
  "w-full rounded-xl border border-[#3d3000] bg-[#1a1400] px-4 py-3.5 text-lg text-white placeholder:text-[#5a4a20] focus:border-[#D4AF37] focus:outline-none";

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [nameInput, setNameInput] = useState("");
  const [nameError, setNameError] = useState("");
  const [presetId, setPresetId] = useState(null);
  const [goalText, setGoalText] = useState("");
  const [deviceType, setDeviceType] = useState("other");

  const { setName, setSex, setGoal, setTrainingSplit, completeOnboarding } =
    useAthleteStore();
  const name = useAthleteStore((s) => s.name);
  const sex = useAthleteStore((s) => s.sex);
  const savedSplit = useAthleteStore((s) => s.trainingSplit);
  const [splitDraft, setSplitDraft] = useState(() =>
    cloneTrainingSplit(savedSplit),
  );

  const current = STEPS[step];
  const next = () => setStep((s) => Math.min(s + 1, STEPS.length - 1));

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      const agent = navigator.userAgent;
      const isIPadOS =
        navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
      if (/iPhone|iPad|iPod/i.test(agent) || isIPadOS) {
        setDeviceType("ios");
      } else if (/Android/i.test(agent)) {
        setDeviceType("android");
      } else if (/Macintosh|Mac OS/i.test(agent)) {
        setDeviceType("mac");
      }
    }, 0);
    return () => window.clearTimeout(timeout);
  }, []);

  function submitName(e) {
    e.preventDefault();
    const result = setName(nameInput);
    if (!result.ok) {
      setNameError(result.message);
      return;
    }
    setNameError("");
    next();
  }

  function continueFromGoal(withGoal) {
    if (withGoal && (presetId || goalText.trim())) {
      setGoal({ presetId, text: goalText });
    }
    next();
  }

  function saveSplitAndContinue() {
    setTrainingSplit(splitDraft);
    next();
  }

  function finishOnboarding() {
    completeOnboarding();
    router.replace("/");
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-lg flex-col px-6 pb-10 pt-[calc(4rem+env(safe-area-inset-top))]">
      {/* Progress */}
      <div className="flex gap-1.5">
        {STEPS.map((s, i) => (
          <div
            key={s}
            className={`h-1 flex-1 rounded-full transition-colors duration-300 ${
              i <= step ? "bg-[#D4AF37]" : "bg-[#2a2000]"
            }`}
          />
        ))}
      </div>

      <div
        key={current}
        className="fade-up flex flex-1 flex-col justify-center"
      >
        {current === "pitch" && (
          <section
            className="relative isolate overflow-hidden rounded-3xl border border-[#2a2000] p-5 shadow-[0_16px_48px_rgba(0,0,0,0.32)]"
            style={{
              backgroundImage:
                "linear-gradient(180deg, rgb(7 8 9 / 70%), rgb(7 8 9 / 88%)), url('/images/greek-statue-back.png')",
              backgroundPosition: "center 54%",
              backgroundSize: "cover",
            }}
          >
            <div className="relative">
              <div className="flex items-center gap-3">
                <BrandMark size={44} />
                <p className="font-display text-sm font-semibold uppercase tracking-[0.2em] text-[#D4AF37] select-none">
                  {APP_NAME}
                </p>
              </div>
              <h1 className="mt-6 text-4xl font-bold leading-tight text-white">
                {APP_TAGLINE}
              </h1>
              <p className="mt-5 text-[#b8a060]">
                Four foundations. Six phases each. Every set you log lights the
                way toward the skills you once thought were out of reach.
              </p>
              <button onClick={next} className={`${primaryBtn} mt-10`}>
                Begin
              </button>
            </div>
          </section>
        )}

        {current === "name" && (
          <form onSubmit={submitName}>
            <h1 className="text-3xl font-bold text-white">
              What should we call you?
            </h1>
            <p className="mt-2 text-[#8a7040]">
              Your name, as it will be written in the archive.
            </p>
            <input
              autoFocus
              type="text"
              autoComplete="given-name"
              placeholder="Your name"
              maxLength={NAME_MAX_LENGTH}
              value={nameInput}
              aria-invalid={Boolean(nameError)}
              aria-describedby={nameError ? "name-error" : undefined}
              onChange={(e) => {
                setNameInput(e.target.value);
                if (nameError) setNameError("");
              }}
              className={`${inputClass} mt-8 ${
                nameError ? "border-rose-500/70 focus:border-rose-400" : ""
              }`}
            />
            {nameError && (
              <p
                id="name-error"
                role="alert"
                className="mt-2 rounded-xl border border-rose-700/50 bg-rose-950/30 px-3 py-2 text-sm text-rose-200"
              >
                {nameError}
              </p>
            )}
            <button
              type="submit"
              disabled={!nameInput.trim()}
              className={`${primaryBtn} mt-6`}
            >
              Continue
            </button>
          </form>
        )}

        {current === "journey" && (
          <section className="text-center">
            <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full border-2 border-[#D4AF37] bg-[#0d0900] text-3xl font-bold text-[#D4AF37] shadow-[0_0_48px_rgba(212,175,55,0.55)]">
              {name.charAt(0).toUpperCase()}
            </div>
            <h1 className="mt-8 text-3xl font-bold leading-snug text-white">
              This is the beginning of your legendary journey,{" "}
              <span className="text-[#D4AF37]">{name}</span>.
            </h1>
            <button onClick={next} className={`${primaryBtn} mt-10`}>
              Continue
            </button>
          </section>
        )}

        {current === "body" && (
          <section>
            <h1 className="text-3xl font-bold text-white">
              How is your form carved?
            </h1>
            <p className="mt-2 text-[#8a7040]">
              Chooses the figure lit up on your progress heatmap.
            </p>
            <div className="mt-8 grid grid-cols-2 gap-3">
              {[
                { value: "male", label: "Male" },
                { value: "female", label: "Female" },
              ].map((option) => {
                const active = sex === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setSex(option.value)}
                    aria-pressed={active}
                    className={`rounded-xl border px-3 py-6 text-center text-lg font-semibold transition-colors ${
                      active
                        ? "border-[#D4AF37] bg-[#1a1400] text-[#D4AF37] shadow-[0_0_24px_rgba(212,175,55,0.2)]"
                        : "border-[#2a2000] bg-[#0d0900] text-[#b8a060]"
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
            <button
              onClick={next}
              disabled={!sex}
              className={`${primaryBtn} mt-8`}
            >
              Continue
            </button>
          </section>
        )}

        {current === "goal" && (
          <section>
            <h1 className="text-3xl font-bold text-white">
              What are you chasing?
            </h1>
            <p className="mt-2 text-[#8a7040]">
              Optional — pick one, or write your own.
            </p>

            <div className="mt-6 grid grid-cols-2 gap-2">
              {asArray(GOAL_PRESETS).map((g, index) => {
                const active = presetId === g?.id;
                return (
                  <button
                    key={g?.id ?? `goal-${index}`}
                    type="button"
                    onClick={() => setPresetId(active ? null : g?.id)}
                    aria-pressed={active}
                    className={`rounded-xl border px-3 py-3 text-left text-sm font-medium transition-colors ${
                      active
                        ? "border-[#D4AF37] bg-[#1a1400] text-[#D4AF37]"
                        : "border-[#2a2000] bg-[#0d0900] text-[#b8a060]"
                    }`}
                  >
                    {g?.label}
                  </button>
                );
              })}
            </div>

            <input
              type="text"
              placeholder="Or in your own words…"
              value={goalText}
              onChange={(e) => setGoalText(e.target.value)}
              className={`${inputClass} mt-4 text-base`}
            />

            <button
              onClick={() => continueFromGoal(true)}
              disabled={!presetId && !goalText.trim()}
              className={`${primaryBtn} mt-6`}
            >
              Set my goal
            </button>
            <button
              onClick={() => continueFromGoal(false)}
              className={`${ghostBtn} mt-2`}
            >
              Skip for now
            </button>
          </section>
        )}

        {current === "split" && (
          <section>
            <h1 className="text-3xl font-bold text-white">
              Choose your training split
            </h1>
            <p className="mt-2 text-[#8a7040]">
              Choose your training days. or use the recommended split,
              you can edit your split any time from your profile.
            </p>
            <div className="mt-6 max-h-[50dvh] overflow-y-auto pr-1">
              <TrainingSplitEditor
                value={splitDraft}
                onChange={setSplitDraft}
              />
            </div>
            <button
              onClick={saveSplitAndContinue}
              className={`${primaryBtn} mt-6`}
            >
              Save split & continue
            </button>
          </section>
        )}

        {current === "install" && (
          <section className="relative isolate overflow-hidden rounded-3xl border border-[#2a2000] bg-[#0d0900] p-6 text-center shadow-[0_16px_48px_rgba(0,0,0,0.32)]">
            <div
              className="absolute inset-0 -z-10 opacity-35"
              style={{
                backgroundImage:
                  "linear-gradient(180deg, rgb(7 8 9 / 35%), rgb(7 8 9 / 15%)), url('/images/greek-statue-back.png')",
                backgroundPosition: "center 60%",
                backgroundSize: "cover",
              }}
            />
            <BrandMark size={56} className="mx-auto" />
            <p className="mt-6 text-xs font-bold uppercase tracking-[0.28em] text-[#D4AF37]">
              Welcome to Caliixte{name ? `, ${name}` : ""}
            </p>
            <h1 className="mt-3 text-3xl font-bold leading-tight text-white">
              Your next chapter starts now.
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#b8a060]">
              Add Caliixte to your home screen for a focused, app-like training
              experience.
            </p>
            <div className="mt-6 rounded-2xl border border-[#2a2000] bg-[#0d0900]/90 p-4 text-left">
              <p className="text-xs font-bold uppercase tracking-widest text-[#D4AF37]">
                {deviceType === "ios"
                  ? "Install on iPhone or iPad"
                  : deviceType === "android"
                    ? "Install on Android"
                    : deviceType === "mac"
                      ? "Install on your Mac"
                      : "Install on your device"}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-[#b8a060]">
                {deviceType === "ios"
                  ? "In Safari, tap the menu, tap 'Share', then more, then choose 'Add to Home Screen' and confirm."
                  : deviceType === "android"
                    ? "In Chrome, open the browser menu and choose Install app or Add to Home screen."
                    : deviceType === "mac"
                      ? "In Safari, choose File → Add to Dock. In Chrome, use the install icon in the address bar or the browser menu."
                      : "Open the browser menu and look for Install app or Add to Home screen. On iPhone or iPad, use Safari’s Share menu and choose Add to Home Screen."}
              </p>
            </div>
            <button onClick={finishOnboarding} className={`${primaryBtn} mt-6`}>
              Enter Caliixte
            </button>
          </section>
        )}
      </div>
    </main>
  );
}
