"use client";

// View 1 — Branch screen.
// A simple, linear, vertical list of one branch's 6 phases. No pan/zoom.
// This is the fast, functional day-to-day logging view.

import { useState } from "react";
import { APP_NAME, APP_TAGLINE } from "@/config";
import { BRANCHES, PHASE_LABELS } from "@/data/branches";
import BottomSheet from "@/components/BottomSheet";

export default function BranchScreen() {
  const branch = BRANCHES.push; // V1: Push only
  const [selected, setSelected] = useState(null);

  return (
    <main className="mx-auto max-w-lg px-5 pb-28 pt-8">
      <header>
        <h1 className="text-lg font-bold tracking-widest text-[#D4AF37]">
          {APP_NAME}
        </h1>
        <p className="mt-1 text-sm text-[#8a7040]">{APP_TAGLINE}</p>
      </header>

      <section className="mt-8">
        <h2 className="text-2xl font-bold text-white">{branch.name} Branch</h2>
        <p className="mt-1 text-sm text-[#8a7040]">
          Six phases. Phase 6 is the skill.
        </p>

        <ol className="mt-6 space-y-3">
          {branch.phases.map((p) => {
            const isActive = p.phase === 1; // V1: no gating; Phase 1 is the active start
            return (
              <li key={p.phase}>
                <button
                  onClick={() => setSelected(p)}
                  className={`flex w-full items-center gap-4 rounded-2xl border p-4 text-left transition-colors active:bg-[#1a1400] ${
                    isActive
                      ? "border-[#D4AF37]/50 bg-[#0d0900] shadow-[0_0_22px_rgba(212,175,55,0.18)]"
                      : "border-[#2a2000] bg-[#0d0900]/70"
                  }`}
                >
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border font-bold ${
                      isActive
                        ? "border-[#D4AF37] text-[#D4AF37]"
                        : "border-[#3d3000] text-[#b8a060]"
                    }`}
                  >
                    {p.phase}
                  </span>
                  <span className="min-w-0">
                    <span
                      className={`block text-xs font-semibold uppercase tracking-widest ${
                        isActive ? "text-[#D4AF37]" : "text-[#8a7040]"
                      }`}
                    >
                      Phase {p.phase} — {PHASE_LABELS[p.phase]}
                    </span>
                    <span className="mt-0.5 block font-medium text-white">
                      {p.name}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </section>

      {selected && (
        <BottomSheet
          key={selected.phase}
          branch={branch}
          phase={selected}
          onClose={() => setSelected(null)}
        />
      )}
    </main>
  );
}
