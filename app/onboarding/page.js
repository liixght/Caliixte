"use client";

// Onboarding: pitch -> name -> "legendary journey" -> optional goal -> Branch view.
// Local only (Zustand + localStorage). No auth.

import { useState } from "react";
import { useRouter } from "next/navigation";
import { APP_NAME, APP_TAGLINE } from "@/config";
import { GOAL_PRESETS } from "@/data/goals";
import { useAthleteStore } from "@/store/useAthleteStore";

const STEPS = ["pitch", "name", "journey", "goal"];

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
  const [presetId, setPresetId] = useState(null);
  const [goalText, setGoalText] = useState("");

  const { setName, setGoal, completeOnboarding } = useAthleteStore();
  const name = useAthleteStore((s) => s.name);

  const current = STEPS[step];
  const next = () => setStep((s) => Math.min(s + 1, STEPS.length - 1));

  function submitName(e) {
    e.preventDefault();
    if (!nameInput.trim()) return;
    setName(nameInput);
    next();
  }

  function finish(withGoal) {
    if (withGoal && (presetId || goalText.trim())) {
      setGoal({ presetId, text: goalText });
    }
    completeOnboarding();
    router.replace("/");
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-lg flex-col px-6 pb-10 pt-16">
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

      <div key={current} className="fade-up flex flex-1 flex-col justify-center">
        {current === "pitch" && (
          <section>
            <p className="text-sm font-bold uppercase tracking-[0.3em] text-[#D4AF37]">
              {APP_NAME}
            </p>
            <h1 className="mt-4 text-4xl font-bold leading-tight text-white">
              {APP_TAGLINE}
            </h1>
            <p className="mt-5 text-[#b8a060]">
              Four foundations. Six phases each. Every set you log lights the
              way toward the skills you once thought were out of reach.
            </p>
            <button onClick={next} className={`${primaryBtn} mt-10`}>
              Begin
            </button>
          </section>
        )}

        {current === "name" && (
          <form onSubmit={submitName}>
            <h1 className="text-3xl font-bold text-white">
              What should we call you?
            </h1>
            <p className="mt-2 text-[#8a7040]">Your name, as it will be written in the archive.</p>
            <input
              autoFocus
              type="text"
              autoComplete="given-name"
              placeholder="Your name"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              className={`${inputClass} mt-8`}
            />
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

        {current === "goal" && (
          <section>
            <h1 className="text-3xl font-bold text-white">
              What are you chasing?
            </h1>
            <p className="mt-2 text-[#8a7040]">
              Optional — pick one, or write your own.
            </p>

            <div className="mt-6 grid grid-cols-2 gap-2">
              {GOAL_PRESETS.map((g) => {
                const active = presetId === g.id;
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setPresetId(active ? null : g.id)}
                    aria-pressed={active}
                    className={`rounded-xl border px-3 py-3 text-left text-sm font-medium transition-colors ${
                      active
                        ? "border-[#D4AF37] bg-[#1a1400] text-[#D4AF37]"
                        : "border-[#2a2000] bg-[#0d0900] text-[#b8a060]"
                    }`}
                  >
                    {g.label}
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
              onClick={() => finish(true)}
              disabled={!presetId && !goalText.trim()}
              className={`${primaryBtn} mt-6`}
            >
              Set my goal
            </button>
            <button onClick={() => finish(false)} className={`${ghostBtn} mt-2`}>
              Skip for now
            </button>
          </section>
        )}
      </div>
    </main>
  );
}
