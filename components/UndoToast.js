"use client";

// Small transient receipt shown after a log or a delete. The parent owns the
// eight-second timer and the undo/restore action.
export default function UndoToast({
  message = "Logged.",
  onUndo,
  elevated = false,
}) {
  if (!onUndo) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      data-undo-toast
      className={`fixed left-1/2 z-[90] flex w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-1 rounded-full border border-[#D4AF37]/50 bg-[#1a1400] py-1 pl-4 pr-1 text-sm font-semibold text-white shadow-[0_12px_36px_rgba(0,0,0,0.65)] ${
        elevated
          ? "bottom-[calc(6.5rem+env(safe-area-inset-bottom))]"
          : "bottom-[calc(var(--keyboard-reserve)+1rem+env(safe-area-inset-bottom))]"
      }`}
    >
      <span>{message}</span>
      <button
        type="button"
        onClick={onUndo}
        className="min-h-11 rounded-full px-3 font-bold text-[#D4AF37] underline decoration-[#D4AF37]/60 underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37] active:bg-[#2a2000]"
      >
        Undo
      </button>
    </div>
  );
}
