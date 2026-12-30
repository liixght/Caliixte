import Link from "next/link";
import BrandMark from "@/components/BrandMark";
import { PROGRESSION_RULES } from "@/lib/progression";

const CARDS = [
  {
    title: "The benchmark",
    body: "Every strength phase has one benchmark movement and a target. You log the reps or hold time you actually complete. A variation or an easier set is practice; only the benchmark at its target counts toward clearing the phase.",
  },
  {
    title: `${PROGRESSION_RULES.clearDaysRequired} different days to clear`,
    body: `A phase clears when you hit the benchmark target on ${PROGRESSION_RULES.clearDaysRequired} different calendar days. Two sets on the same day count as one day. For a per-side movement, your left side and right side must both reach the target on that day.`,
  },
  {
    title: "What a cleared phase means",
    body: "Clearing a phase also counts every phase below it as cleared. Clearing phase 3 gives you phases 1, 2 and 3. A single log in a later phase never clears that phase or the phases below it.",
  },
  {
    title: "Focus",
    body: "Focus is the phase your Today card starts and the one marked “You are here” on the ladder. Each branch starts at phase 1. When you prove your current focus phase on enough days, focus moves forward one phase at a time. At phase 6 it stays at phase 6.",
  },
  {
    title: "Retrain a phase",
    body: "Open any phase that is not your current focus and tap “Retrain this phase”. Focus moves to that phase, and you need new proof logged after you retrain to move forward again. Phases you already cleared stay on your record, and the phase you are retraining is tagged “Retraining”.",
  },
  {
    title: "Fixing a mistaken log",
    body: "After logging you can tap Undo for 8 seconds. You can also delete an entry from the last 5 entries in a phase sheet, a skill step or your fitness history. Cleared phases and focus are recalculated from the entries that remain.",
  },
];

export default function ProgressionPage() {
  return (
    <main className="mx-auto max-w-lg px-5 pb-32 pt-[calc(1.5rem+env(safe-area-inset-top))]">
      <header>
        <Link
          href="/"
          className="inline-flex min-h-11 items-center gap-1 rounded-full border border-[#2a2000] px-3 py-2 text-sm font-semibold text-[#D4AF37]"
        >
          ‹ Back to Home
        </Link>
        <div className="mt-5 flex items-center gap-3">
          <BrandMark size={36} />
          <p className="font-display text-xs font-bold uppercase tracking-[0.2em] text-[#D4AF37]">
            Strength progression
          </p>
        </div>
        <h1 className="mt-2 text-3xl font-bold text-white">
          How progression works
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[#b8a060]">
          Phases follow the proof in your log, not a single set or a single
          workout.
        </p>
      </header>

      <ol className="mt-6 space-y-3">
        {CARDS.map((card, index) => (
          <li
            key={card.title}
            className="rounded-2xl border border-[#2a2000] bg-[#0d0900] p-4"
          >
            <div className="flex items-start gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#D4AF37]/50 text-xs font-bold text-[#D4AF37]">
                {index + 1}
              </span>
              <div className="min-w-0">
                <h2 className="font-semibold text-white">{card.title}</h2>
                <p className="mt-1 text-sm leading-relaxed text-[#b8a060]">
                  {card.body}
                </p>
              </div>
            </div>
          </li>
        ))}
      </ol>

      <p className="mt-5 rounded-2xl border border-[#2a2000] bg-[#0a0700] p-4 text-xs leading-relaxed text-[#8a7040]">
        Benchmarks and targets come from the exercise catalog. If a phase names
        a benchmark with no target yet, it will not clear until a target is set.
      </p>
    </main>
  );
}
