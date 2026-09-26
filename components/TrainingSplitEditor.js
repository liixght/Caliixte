import { BRANCHES, BRANCH_ORDER } from "@/data/branches";
import {
  DEFAULT_TRAINING_SPLIT,
  normalizeTrainingSplit,
  toggleSplitBranch,
  WEEK_DAYS,
} from "@/data/trainingSplit";

export default function TrainingSplitEditor({ value, onChange }) {
  const split = normalizeTrainingSplit(value);

  function toggle(dayId, branchId) {
    onChange(toggleSplitBranch(split, dayId, branchId));
  }

  return (
    <div>
      <p className="text-sm text-[#8a7040]">
        Choose up to two branches per day. Mark a day as rest or leave it
        unscheduled.
      </p>

      <div className="mt-5 space-y-3">
        {WEEK_DAYS.map((day) => {
          const assignment = split[day.id];
          const selected = Array.isArray(assignment) ? assignment : [];
          const isUnscheduled = assignment === null;
          const isRestDay =
            Array.isArray(assignment) && assignment.length === 0;
          const full = selected.length >= 2;

          return (
            <fieldset
              key={day.id}
              className="rounded-2xl border border-[#2a2000] bg-[#0d0900] p-4"
            >
              <legend className="sr-only">{day.label}</legend>
              <div className="flex items-center justify-between gap-3">
                <span className="font-semibold text-white">{day.label}</span>
                <span className="text-right text-xs text-[#8a7040]">
                  {isUnscheduled
                    ? "Not set"
                    : isRestDay
                      ? "Rest day"
                      : selected.map((id) => BRANCHES[id].name).join(" + ")}
                </span>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  aria-pressed={isRestDay}
                  onClick={() => onChange({ ...split, [day.id]: [] })}
                  className={`rounded-lg border px-2 py-2 text-xs font-semibold transition-colors ${
                    isRestDay
                      ? "border-[#D4AF37] bg-[#D4AF37] text-black"
                      : "border-[#3d3000] bg-[#1a1400] text-[#b8a060] active:border-[#D4AF37]"
                  }`}
                >
                  Rest day
                </button>
                <button
                  type="button"
                  aria-pressed={isUnscheduled}
                  onClick={() => onChange({ ...split, [day.id]: null })}
                  className={`rounded-lg border px-2 py-2 text-xs font-semibold transition-colors ${
                    isUnscheduled
                      ? "border-[#D4AF37] bg-[#D4AF37] text-black"
                      : "border-[#3d3000] bg-[#1a1400] text-[#b8a060] active:border-[#D4AF37]"
                  }`}
                >
                  Not set
                </button>
              </div>

              <div className="mt-2 grid grid-cols-4 gap-2">
                {BRANCH_ORDER.map((branchId) => {
                  const active = selected.includes(branchId);
                  const disabled = full && !active;

                  return (
                    <button
                      key={branchId}
                      type="button"
                      aria-pressed={active}
                      disabled={disabled}
                      onClick={() => toggle(day.id, branchId)}
                      className={`rounded-lg border px-2 py-2 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-35 ${
                        active
                          ? "border-[#D4AF37] bg-[#D4AF37] text-black"
                          : "border-[#3d3000] bg-[#1a1400] text-[#b8a060] active:border-[#D4AF37]"
                      }`}
                    >
                      {BRANCHES[branchId].name}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          );
        })}
      </div>

      <button
        type="button"
        onClick={() => onChange(normalizeTrainingSplit(DEFAULT_TRAINING_SPLIT))}
        className="mt-4 w-full rounded-xl border border-[#3d3000] py-3 text-sm font-medium text-[#b8a060] active:bg-[#1a1400]"
      >
        Restore default split
      </button>
    </div>
  );
}
