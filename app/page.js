"use client";

// View 1 — Branch screen.
// A simple, linear, vertical list of one branch's 6 phases. No pan/zoom.
// This is the fast, functional day-to-day logging view.
// A segmented switcher at the top selects which branch is shown.

import { useState } from "react";
import { APP_NAME, APP_TAGLINE } from "@/config";
import { BRANCHES, BRANCH_ORDER, PHASE_LABELS } from "@/data/branches";
import BottomSheet from "@/components/BottomSheet";
import { useSessionStore, useHydrated } from "@/store/useSessionStore";

export default function BranchScreen() {
  const [branchId, setBranchId] = useState("push");
  const [selected, setSelected] = useState(null);
  const branch = BRANCHES[branchId];

  const hydrated = useHydrated();
  const sets = useSessionStore((s) => s.sets);
  const countFor = (phase) =>
    sets.filter((s) => s.branchId === branchId && s.phase === phase).length;

  function switchBranch(id) {
    setBranchId(id);
    setSelected(null);
  }

  return (
    <main className="mx-auto max-w-lg px-5 pb-28 pt-8">
      <header>
        <h1 className="text-lg font-bold tracking-widest text-[#D4AF37]">
          {APP_NAME}
        </h1>
        <p className="mt-1 text-sm text-[#8a7040]">{APP_TAGLINE}</p>
      </header>

      {/* Branch switcher */}
      <nav
        aria-label="Branch"
        className="mt-6 grid grid-cols-4 gap-1 rounded-2xl border border-[#2a2000] bg-[#0d0900] p-1"
      >
        {BRANCH_ORDER.map((id) => {
          const active = id === branchId;
          return (
            <button
              key={id}
              onClick={() => switchBranch(id)}
              aria-pressed={active}
              className={`rounded-xl py-2 text-sm font-semibold transition-colors ${
                active
                  ? "bg-[#D4AF37] text-black shadow-[0_0_16px_rgba(212,175,55,0.35)]"
                  : "text-[#8a7040] active:bg-[#1a1400]"
              }`}
            >
              {BRANCHES[id].name}
            </button>
          );
        })}
      </nav>

      <section className="mt-8">
        <h2 className="text-2xl font-bold text-white">{branch.name} Branch</h2>
        <p className="mt-1 text-sm text-[#8a7040]">
          Six phases. Phase 6 is the skill.
        </p>

        <ol className="mt-6 space-y-3">
          {branch.phases.map((p) => {
            const isActive = p.phase === 1; // No gating yet; Phase 1 is the active start
            const count = hydrated ? countFor(p.phase) : 0;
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
                  <span className="min-w-0 flex-1">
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
                  {count > 0 && (
                    <span className="shrink-0 rounded-full border border-[#D4AF37]/40 px-2 py-0.5 text-xs font-semibold text-[#D4AF37]">
                      {count} {count === 1 ? "set" : "sets"}
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ol>
      </section>

      {selected && (
        <BottomSheet
          key={`${branchId}-${selected.phase}`}
          branch={branch}
          phase={selected}
          onClose={() => setSelected(null)}
        />
      )}
    </main>
  );
}
