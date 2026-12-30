"use client";

import { useEffect, useMemo, useState } from "react";
import { APP_NAME } from "@/config";
import BrandMark from "@/components/BrandMark";
import { SKILL_CATEGORIES, SKILL_PATHS, SKILL_STEPS } from "@/data/skills";
import { asArray } from "@/lib/dataWarnings";
import SkillPracticeScreen from "@/components/SkillPracticeScreen";
import { MuscleGroupStrip } from "@/components/MuscleGroupStrip";
import PosterBackground from "@/components/PosterBackground";
import { useSessionStore } from "@/store/useSessionStore";
import { useVisibleSession } from "@/lib/useVisibleSession";
import { achievedSkillStepIds } from "@/lib/records";
import { formatSetMetric, recentFirst, relativeDay } from "@/lib/progress";
import UndoToast from "@/components/UndoToast";
import { playActionSound, playCelebrationSound } from "@/lib/sounds";

function SkillsBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 bg-[#070809] bg-no-repeat"
      style={{
        backgroundImage:
          "linear-gradient(180deg, rgb(7 8 9 / 24%) 0%, rgb(7 8 9 / 38%) 58%, rgb(7 8 9 / 72%) 100%), url('/images/greek-statue-skills.png')",
        backgroundSize: "100% 100%, auto 94%",
        backgroundPosition: "center, center bottom",
      }}
    />
  );
}

function formatBest(step, records) {
  if (!step) return null;
  const values = asArray(records)
    .map((record) => (step.mode === "hold" ? record?.holdSeconds : record?.reps))
    .filter((value) => Number.isFinite(value));
  if (values.length === 0) return null;
  const best = Math.max(...values);
  return step.mode === "hold" ? `${best}s best hold` : `${best} reps best`;
}

export default function SkillsScreen() {
  const [category, setCategory] = useState("All skills");
  const [selectedPathId, setSelectedPathId] = useState(null);
  const [practiceStepId, setPracticeStepId] = useState(null);
  const [confirmingStepId, setConfirmingStepId] = useState(null);

  const [practiceSide, setPracticeSide] = useState(null);
  const [undoReceipt, setUndoReceipt] = useState(null);
  const visible = useVisibleSession();
  const sets = visible.sets;
  const skillSets = visible.skillSets;
  const logSkillSet = useSessionStore((state) => state.logSkillSet);
  const setSkillStepAchieved = useSessionStore(
    (state) => state.setSkillStepAchieved,
  );
  const removeSkillSet = useSessionStore((state) => state.removeSkillSet);
  const restoreSkillSet = useSessionStore((state) => state.restoreSkillSet);
  const removeSet = useSessionStore((state) => state.removeSet);
  const restoreSet = useSessionStore((state) => state.restoreSet);

  const completedStepIds = useMemo(
    () => achievedSkillStepIds(visible.skillStepEvents),
    [visible.skillStepEvents],
  );
  const recordsByStepId = useMemo(() => {
    const records = Object.fromEntries(
      Object.keys(SKILL_STEPS).map((stepId) => [stepId, []]),
    );

    for (const record of skillSets) {
      records[record?.stepId]?.push({ ...record, entryKind: "skill-set" });
    }
    for (const step of Object.values(SKILL_STEPS)) {
      for (const set of sets) {
        if (asArray(step?.linkedMovementIds).includes(set?.movementId)) {
          records[step?.id]?.push({ ...set, entryKind: "set" });
        }
      }
    }
    return records;
  }, [sets, skillSets]);

  useEffect(() => {
    if (!undoReceipt) return undefined;
    const receiptId = undoReceipt.id;
    const timer = window.setTimeout(() => {
      setUndoReceipt((current) => (current?.id === receiptId ? null : current));
    }, 8000);
    return () => window.clearTimeout(timer);
  }, [undoReceipt]);

  function openPractice(stepId) {
    setPracticeSide(SKILL_STEPS[stepId]?.perSide ? "left" : null);
    setPracticeStepId(stepId);
  }

  function handlePracticeLog(metrics) {
    const record = logSkillSet({
      pathId: selectedPath.id,
      stepId: practiceStep.id,
      ...metrics,
    });
    if (!record) return null;
    setUndoReceipt({
      kind: "skill-set",
      id: record.id,
      side: metrics.side ?? null,
      message: "Logged.",
    });
    return record;
  }

  function undoLastChange() {
    if (!undoReceipt) return;
    playActionSound();
    const { kind, id, message, side } = undoReceipt;
    if (message === "Logged.") {
      // Undo a log by tombstoning it. If the left side was just undone while
      // the right-side prompt is open, return to the left prompt.
      if (kind === "skill-set") removeSkillSet(id);
      else removeSet(id);
      if (side === "left" && practiceStepId) setPracticeSide("left");
    } else if (kind === "skill-set") {
      restoreSkillSet(id);
    } else {
      restoreSet(id);
    }
    setUndoReceipt(null);
  }

  function deleteEntry(entry) {
    playActionSound();
    if (entry.entryKind === "set") removeSet(entry.id);
    else removeSkillSet(entry.id);
    setUndoReceipt({
      kind: entry.entryKind,
      id: entry.id,
      message: "Deleted.",
    });
  }

  const visiblePaths = asArray(SKILL_PATHS).filter(
    (path) => category === "All skills" || path?.category === category,
  );
  const selectedPath = asArray(SKILL_PATHS).find(
    (path) => path?.id === selectedPathId,
  );

  function openPath(pathId) {
    setSelectedPathId(pathId);
    setPracticeStepId(null);
    setPracticeSide(null);
    setConfirmingStepId(null);
  }

  function showCatalog() {
    setSelectedPathId(null);
    setPracticeStepId(null);
    setPracticeSide(null);
    setConfirmingStepId(null);
  }

  const practiceStep = selectedPath && SKILL_STEPS[practiceStepId];
  if (selectedPath && practiceStep) {
    return (
      <>
        <SkillPracticeScreen
          path={selectedPath}
          step={practiceStep}
          side={practiceSide}
          onSideChange={setPracticeSide}
          onClose={() => setPracticeStepId(null)}
          onLog={handlePracticeLog}
        />
        {undoReceipt && (
          <UndoToast
            message={undoReceipt.message}
            onUndo={undoLastChange}
          />
        )}
      </>
    );
  }

  if (selectedPath) {
    // Only steps that actually resolve are rendered. A broken reference in the
    // data is skipped instead of crashing the roadmap.
    const pathSteps = asArray(selectedPath.stepIds)
      .map((stepId) => ({ stepId, step: SKILL_STEPS[stepId] }))
      .filter(({ step }) => step);

    const pathCompletedCount = pathSteps.filter(({ stepId }) =>
      completedStepIds.has(stepId),
    ).length;
    const pathLogCount = pathSteps.reduce(
      (total, { stepId }) => total + (recordsByStepId[stepId]?.length ?? 0),
      0,
    );
    const furthestActiveIndex = pathSteps.reduce(
      (furthest, { stepId }, index) =>
        completedStepIds.has(stepId) || recordsByStepId[stepId]?.length
          ? index
          : furthest,
      -1,
    );

    return (
      <>
        <SkillsBackground />
        <main className="relative z-10 mx-auto max-w-lg px-5 pb-32 pt-[calc(1.5rem+env(safe-area-inset-top))]">
          <header>
            <button
              type="button"
              onClick={showCatalog}
              className="text-sm font-semibold text-[#D4AF37]"
            >
              ‹ All skills
            </button>
            <div className="mt-5 flex items-center gap-2">
              <BrandMark size={30} />
              <p className="font-display text-xs font-bold uppercase tracking-[0.2em] text-[#D4AF37]">
                {APP_NAME} · Skill roadmap
              </p>
            </div>
            <h1 className="mt-2 text-3xl font-bold text-white">
              {selectedPath.name}
            </h1>
            <p className="mt-2 text-sm text-[#8a7040]">
              {selectedPath.summary}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <span className="rounded-full border border-[#2a2000] px-3 py-1 text-xs text-[#b8a060]">
                {selectedPath.difficulty}
              </span>
              <span className="rounded-full border border-[#2a2000] px-3 py-1 text-xs text-[#b8a060]">
                {selectedPath.category}
              </span>
            </div>
          </header>

          <section
            aria-label="Roadmap progress"
            className="mt-5 rounded-2xl border border-[#2a2000] bg-[#0d0900] p-4"
          >
            <div className="flex justify-between gap-3 text-sm">
              <span className="font-semibold text-white">
                {pathCompletedCount} of {pathSteps.length} steps
                achieved
              </span>
              <span className="text-[#8a7040]">
                {pathLogCount} practice {pathLogCount === 1 ? "set" : "sets"}
              </span>
            </div>
            <div
              role="progressbar"
              aria-label="Roadmap steps achieved"
              aria-valuemin={0}
              aria-valuemax={pathSteps.length}
              aria-valuenow={pathCompletedCount}
              className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#2a2000]"
            >
              <div
                className="h-full rounded-full bg-[#D4AF37] transition-all"
                style={{
                  width: `${pathSteps.length ? (pathCompletedCount / pathSteps.length) * 100 : 0}%`,
                }}
              />
            </div>
            <p className="mt-3 text-xs leading-relaxed text-[#8a7040]">
              Practice logs show what you have trained. Mark a step achieved
              when you are ready; the roadmap never locks later steps. To review
              or undo history, scroll to a step&apos;s “Last 5 entries”; linked
              strength sets appear there too.
            </p>
          </section>

          <ol className="mt-6" aria-label={`${selectedPath.name} progression`}>
            {pathSteps.map(({ stepId, step }, index) => {
              const stepRecords = recordsByStepId[stepId] ?? [];
              const achieved = completedStepIds.has(stepId);
              const isFurthest = index === furthestActiveIndex;
              const isSuggested =
                furthestActiveIndex < pathSteps.length - 1 &&
                index === furthestActiveIndex + 1;
              const best = formatBest(step, stepRecords);
              const status = achieved
                ? "Achieved"
                : isFurthest && stepRecords.length
                  ? "Training"
                  : isSuggested
                    ? "Suggested next"
                    : stepRecords.length
                      ? "Practice logged"
                      : "Not logged";
              const isConfirming = confirmingStepId === stepId;

              return (
                <li key={stepId} className="flex gap-3">
                  <div className="flex w-8 shrink-0 flex-col items-center">
                    <span
                      className={`flex h-8 w-8 items-center justify-center rounded-full border text-xs font-bold ${
                        achieved
                          ? "border-[#D4AF37] bg-[#D4AF37] text-black"
                          : isFurthest
                            ? "border-[#D4AF37] text-[#D4AF37]"
                            : "border-[#3d3000] text-[#8a7040]"
                      }`}
                      aria-label={`Step ${index + 1}: ${status}`}
                    >
                      {achieved ? "✓" : index + 1}
                    </span>
                    {index < pathSteps.length - 1 && (
                      <span className="my-1 w-px flex-1 bg-[#2a2000]" />
                    )}
                  </div>

                  <section className="relative isolate mb-3 min-w-0 flex-1 overflow-hidden rounded-2xl border border-[#2a2000] bg-[#0d0900] p-4">
                    <PosterBackground media={step.media} />
                    <div className="relative z-10">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-xs font-semibold uppercase tracking-wider text-[#8a7040]">
                            {status}
                          </p>
                          <h2 className="mt-1 font-semibold text-white">
                            {step.name}
                          </h2>
                        </div>
                        {best && (
                          <span className="shrink-0 rounded-lg bg-[#1a1400] px-2 py-1 text-xs text-[#b8a060]">
                            {best}
                          </span>
                        )}
                      </div>
                      <p className="mt-2 text-sm leading-relaxed text-[#b8a060]">
                        {step.cue}
                      </p>
                      <MuscleGroupStrip
                        muscles={step.muscles}

                        className="mt-3"
                      />
                      <p className="mt-2 text-xs text-[#8a7040]">
                        {stepRecords.length} logged{" "}
                        {stepRecords.length === 1 ? "set" : "sets"}
                      </p>

                      <div className="mt-4 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => openPractice(stepId)}
                          className="rounded-lg border border-[#3d3000] px-3 py-2 text-sm font-semibold text-[#D4AF37]"
                        >
                          Practice
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            playActionSound();
                            if (achieved) {
                              setSkillStepAchieved(stepId, false);
                              setConfirmingStepId(null);
                            } else if (stepRecords.length < 3) {
                              setConfirmingStepId(stepId);
                            } else {
                              setSkillStepAchieved(stepId, true);
                              playCelebrationSound();
                              setConfirmingStepId(null);
                            }
                          }}
                          aria-pressed={achieved}
                          className={`rounded-lg px-3 py-2 text-sm font-semibold ${
                            achieved
                              ? "bg-[#1a1400] text-[#b8a060]"
                              : "bg-[#D4AF37] text-black"
                          }`}
                        >
                          {achieved ? "Undo achieved" : "Mark achieved"}
                        </button>
                      </div>

                      {stepRecords.length > 0 && (
                        <div
                          className="mt-4 border-t border-[#2a2000] pt-3"
                          aria-label={`Last 5 entries for ${step.name}`}
                        >
                          <p className="text-[11px] font-semibold uppercase tracking-widest text-[#8a7040]">
                            Last 5 entries
                          </p>
                          <ul className="mt-2 divide-y divide-[#2a2000] rounded-xl border border-[#2a2000] bg-[#0a0700]">
                            {recentFirst(stepRecords, 5).map((entry) => (
                              <li
                                key={entry.id}
                                data-skill-history-entry={entry.id}
                                className="flex items-center justify-between gap-2 px-3 py-2"
                              >
                                <p className="min-w-0 text-xs text-[#b8a060]">
                                  <span className="font-semibold text-white">
                                    {formatSetMetric(entry, step.mode)}
                                  </span>
                                  {entry.side ? ` · ${entry.side}` : ""} ·{" "}
                                  {relativeDay(entry.createdAt ?? entry.loggedAt)}
                                  {entry.entryKind === "set" && (
                                    <span className="text-[#8a7040]"> · strength log</span>
                                  )}
                                </p>
                                <button
                                  type="button"
                                  onClick={() => deleteEntry(entry)}
                                  aria-label={`Delete ${step.name} entry logged ${relativeDay(entry.createdAt ?? entry.loggedAt)}`}
                                  className="min-h-11 shrink-0 rounded-lg border border-[#3d3000] px-3 py-2 text-xs font-semibold text-[#b8a060] transition active:bg-[#1a1400]"
                                >
                                  Delete
                                </button>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {isConfirming && !achieved && (
                        <div
                          role="alert"
                          className="mt-4 rounded-xl border border-amber-700/50 bg-amber-950/20 p-3"
                        >
                          <p className="text-sm leading-relaxed text-[#b8a060]">
                            You have {stepRecords.length} logged{" "}
                            {stepRecords.length === 1 ? "set" : "sets"} for this
                            step. Are you sure you want to mark it achieved with
                            fewer than 3 logged sets?
                          </p>
                          <div className="mt-3 flex gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                playActionSound();
                                setSkillStepAchieved(stepId, true);
                                playCelebrationSound();
                                setConfirmingStepId(null);
                              }}
                              className="flex-1 rounded-lg bg-[#D4AF37] px-3 py-2 text-sm font-semibold text-black"
                            >
                              Mark anyway
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmingStepId(null)}
                              className="flex-1 rounded-lg border border-[#3d3000] px-3 py-2 text-sm font-semibold text-[#b8a060]"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </section>
                </li>
              );
            })}
          </ol>

          <aside className="mt-3 rounded-xl border border-[#2a2000] bg-[#0d0900] p-4">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#8a7040]">
              Starting reference
            </p>
            {selectedPath.source?.url ? (
              <>
                <a
                  href={selectedPath.source.url}
                  target="_blank"
                  rel="noreferrer noopener"
                  aria-label={`${selectedPath.source.title} (opens in a new tab)`}
                  className="mt-2 inline-block text-sm font-medium text-[#D4AF37] underline underline-offset-4"
                >
                  {selectedPath.source.title} ↗
                </a>
                {selectedPath.source.note && (
                  <p className="mt-2 text-xs leading-relaxed text-[#8a7040]">
                    {selectedPath.source.note} Progression standards are editable
                    in the coach-owned skill data.
                  </p>
                )}
              </>
            ) : (
              <p className="mt-2 text-xs leading-relaxed text-[#8a7040]">
                No external reference yet — progression standards are
                coach-curated in the skill data.
              </p>
            )}
          </aside>
        </main>
        {undoReceipt && (
          <UndoToast
            message={undoReceipt.message}
            onUndo={undoLastChange}
          />
        )}
      </>
    );
  }

  const totalSteps = asArray(SKILL_PATHS).reduce(
    (total, path) => total + asArray(path?.stepIds).length,
    0,
  );
  const totalAchieved = asArray(SKILL_PATHS).reduce(
    (total, path) =>
      total +
      asArray(path?.stepIds).filter((stepId) => completedStepIds.has(stepId))
        .length,
    0,
  );
  const totalPracticeSets = Object.values(recordsByStepId).reduce(
    (total, records) => total + records.length,
    0,
  );

  return (
    <>
      <SkillsBackground />
      <main className="relative z-10 mx-auto max-w-lg px-5 pb-32 pt-[calc(1.5rem+env(safe-area-inset-top))]">
        <header>
          <div className="flex items-center gap-3">
            <BrandMark size={40} />
            <p className="font-display text-xs font-bold uppercase tracking-[0.2em] text-[#D4AF37]">
              {APP_NAME}
            </p>
          </div>
          <h1 className="mt-3 text-3xl font-bold text-white">Skills</h1>
          <p className="mt-2 text-sm text-[#8a7040]">
            Choose a goal to explore its coach-curated progression. Difficulty
            bands are guides, not gates.
          </p>
        </header>

        <section className="mt-5 rounded-2xl border border-[#2a2000] `bg-transparent backdrop-blur-xs p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-[#8a7040]">
                Your roadmap progress
              </p>
              <p className="mt-1 font-semibold text-white">
                {totalAchieved} steps achieved
              </p>
            </div>
            <p className="text-right text-xs text-[#8a7040]">
              {totalPracticeSets} logged sets
            </p>
          </div>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#2a2000]">
            <div
              className="h-full rounded-full bg-[#D4AF37]"
              style={{
                width: `${totalSteps ? (totalAchieved / totalSteps) * 100 : 0}%`,
              }}
            />
          </div>
        </section>

        <nav
          aria-label="Filter skills by category"
          className="mt-5 flex flex-wrap gap-2"
        >
          {SKILL_CATEGORIES.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setCategory(item)}
              aria-pressed={category === item}
              className={`rounded-full border backdrop-blur px-3 py-2 text-xs font-semibold transition-colors ${
                category === item
                  ? "border-[#D4AF37] bg-[#1a1400] text-[#D4AF37]"
                  : "border-[#2a2000] text-[#8a7040]"
              }`}
            >
              {item}
            </button>
          ))}
        </nav>

        <section className="mt-5" aria-label="Skill roadmaps">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-widest text-[#8a7040]">
              {category === "All skills" ? "Browse by difficulty" : category}
            </h2>
            <span className="text-xs text-[#8a7040]">
              {visiblePaths.length}{" "}
              {visiblePaths.length === 1 ? "path" : "paths"}
            </span>
          </div>
          <ol className="space-y-3">
            {visiblePaths.map((path, pathIndex) => {
              const pathStepIds = asArray(path?.stepIds);
              const achievedCount = pathStepIds.filter((stepId) =>
                completedStepIds.has(stepId),
              ).length;
              const logCount = pathStepIds.reduce(
                (total, stepId) =>
                  total + (recordsByStepId[stepId]?.length ?? 0),
                0,
              );
              const lastStep = pathStepIds.length
                ? SKILL_STEPS[pathStepIds[pathStepIds.length - 1]]
                : null;

              return (
                <li key={path?.id ?? `path-${pathIndex}`}>
                  <button
                    type="button"
                    onClick={() => openPath(path?.id)}
                    className="relative isolate w-full overflow-hidden rounded-2xl border border-[#2a2000] bg-[#0d0900] p-4 text-left transition-colors active:bg-[#1a1400]"
                  >
                    <PosterBackground media={lastStep?.media} />
                    <span className="relative z-10 block">
                      <span className="flex items-start justify-between gap-3">
                        <span>
                          <span className="block text-xs font-semibold uppercase tracking-widest text-[#D4AF37]">
                            {path?.difficulty} · {path?.category}
                          </span>
                          <span className="mt-1 block text-lg font-semibold text-white">
                            {path?.name}
                          </span>
                        </span>
                        <span
                          className="pt-1 text-[#8a7040]"
                          aria-hidden="true"
                        >
                          ›
                        </span>
                      </span>
                      <span className="mt-2 block text-sm leading-relaxed text-[#b8a060]">
                        {path?.summary}
                      </span>
                      <span className="mt-4 flex items-center justify-between gap-3 border-t border-[#2a2000] pt-3 text-xs">
                        <span className="text-[#8a7040]">
                          {achievedCount}/{pathStepIds.length} steps achieved
                        </span>
                        <span className="text-[#8a7040]">
                          {logCount} practice {logCount === 1 ? "set" : "sets"}
                        </span>
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </section>
      </main>
      {undoReceipt && (
        <UndoToast
          message={undoReceipt.message}
          onUndo={undoLastChange}
        />
      )}
    </>
  );
}
