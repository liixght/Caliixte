import { BRANCH_MUSCLES, MUSCLE_LABELS } from "@/data/muscles";

export function MuscleGroupStrip({ branchId, muscles, className = "" }) {
  const targetMuscles = muscles?.length
    ? muscles
    : (BRANCH_MUSCLES[branchId] ?? []);
  const visibleMuscles = targetMuscles.filter(
    (muscle) => MUSCLE_LABELS[muscle],
  );
  if (visibleMuscles.length === 0) return null;

  return (
    <div
      role="group"
      aria-label={`Muscles involved: ${visibleMuscles
        .map((muscle) => MUSCLE_LABELS[muscle])
        .join(", ")}`}
      className={`flex min-w-0 flex-wrap items-center gap-1.5 ${className}`}
    >
      {visibleMuscles.map((muscle) => (
        <span
          key={muscle}
          className="inline-flex items-center gap-1.5 rounded-full border border-[#3d3000] bg-[#1a1400] px-2.5 py-1 text-[10px] font-semibold leading-4 text-[#b8a060]"
        >
          <span
            aria-hidden="true"
            className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#D4AF37] shadow-[0_0_6px_rgba(212,175,55,0.45)]"
          />
          {MUSCLE_LABELS[muscle]}
        </span>
      ))}
    </div>
  );
}
