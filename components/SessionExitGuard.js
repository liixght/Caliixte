"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { usePathname, useRouter } from "next/navigation";

const SessionExitContext = createContext(null);

export function useSessionExitGuard() {
  const context = useContext(SessionExitContext);
  if (!context) {
    throw new Error("useSessionExitGuard must be used within SessionExitGuard");
  }
  return context;
}

export default function SessionExitGuard({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const [activeSession, setActiveSession] = useState(null);
  const [exitPrompt, setExitPrompt] = useState(null);

  const registerSession = useCallback((session) => {
    setActiveSession(session);
    return () => {
      setActiveSession((current) =>
        current?.id === session.id ? null : current,
      );
    };
  }, []);

  const makeExitPrompt = useCallback((session, onLeave) => {
    const actions = typeof session?.exitActions === "function"
      ? session.exitActions(onLeave)
      : null;
    return {
      eyebrow: "Session in progress",
      title: session.title,
      message: session.message,
      confirmLabel: session.confirmLabel || "Leave session",
      cancelLabel: "Keep session",
      onConfirm: onLeave,
      actions,
    };
  }, []);

  const requestExit = useCallback(
    (onConfirm) => {
      if (!activeSession) {
        onConfirm?.();
        return;
      }
      setExitPrompt(makeExitPrompt(activeSession, onConfirm));
    },
    [activeSession, makeExitPrompt],
  );

  const requestConfirmation = useCallback((confirmation) => {
    setExitPrompt({
      eyebrow: confirmation.eyebrow || "Please confirm",
      title: confirmation.title,
      message: confirmation.message,
      confirmLabel: confirmation.confirmLabel || "Confirm",
      cancelLabel: confirmation.cancelLabel || "Cancel",
      danger: Boolean(confirmation.danger),
      onConfirm: confirmation.onConfirm,
    });
  }, []);

  const completeSession = useCallback((onComplete) => {
    setExitPrompt(null);
    setActiveSession(null);
    onComplete?.();
  }, []);

  useEffect(() => {
    if (!activeSession) return undefined;

    function guardInternalNavigation(event) {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const target = event.target;
      if (!(target instanceof Element)) return;
      const link = target.closest("a[href]");
      if (
        !link ||
        link.hasAttribute("download") ||
        (link.target && link.target !== "_self")
      ) {
        return;
      }

      const destination = new URL(link.href, window.location.href);
      if (
        destination.origin !== window.location.origin ||
        destination.pathname === pathname
      ) {
        return;
      }

      event.preventDefault();
      const href = `${destination.pathname}${destination.search}${destination.hash}`;
      setExitPrompt(
        makeExitPrompt(activeSession, () => router.push(href)),
      );
    }

    document.addEventListener("click", guardInternalNavigation, true);
    return () =>
      document.removeEventListener("click", guardInternalNavigation, true);
  }, [activeSession, makeExitPrompt, pathname, router]);

  function confirmExit() {
    const onConfirm = exitPrompt?.onConfirm;
    setExitPrompt(null);
    onConfirm?.();
  }

  function selectExitAction(action) {
    setExitPrompt(null);
    action?.onSelect?.();
  }

  return (
    <SessionExitContext.Provider
      value={{
        registerSession,
        requestExit,
        requestConfirmation,
        completeSession,
      }}
    >
      {children}
      {exitPrompt && (
        <div className="fixed inset-0 z-100 flex items-center justify-center bg-black/75 p-5">
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="session-exit-title"
            aria-describedby="session-exit-message"
            className="w-full max-w-sm rounded-2xl border border-[#3d3000] bg-[#0d0900] p-5 shadow-2xl"
          >
            <p className="text-xs font-semibold uppercase tracking-widest text-[#D4AF37]">
              {exitPrompt.eyebrow}
            </p>
            <h2
              id="session-exit-title"
              className="mt-2 text-xl font-semibold text-white"
            >
              {exitPrompt.title}
            </h2>
            <p
              id="session-exit-message"
              className="mt-3 text-sm leading-relaxed text-[#b8a060]"
            >
              {exitPrompt.message}
            </p>
            {exitPrompt.actions ? (
              <div className="mt-5 flex flex-col gap-2">
                {exitPrompt.actions.map((action, index) => (
                  <div
                    key={action.label}
                    className={index === exitPrompt.actions.length - 1 ? "mt-1 border-t border-[#2a2000] pt-3" : ""}
                  >
                    <button
                      type="button"
                      onClick={() => selectExitAction(action)}
                      className={`min-h-12 w-full rounded-xl px-4 py-3 text-sm font-semibold active:opacity-80 ${
                        action.variant === "danger"
                          ? "border border-rose-500/70 bg-rose-950 text-rose-100"
                          : action.variant === "secondary"
                            ? "border border-[#3d3000] text-[#D4AF37] active:bg-[#1a1400]"
                            : "bg-[#D4AF37] text-black"
                      }`}
                    >
                      {action.label}
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="mt-5 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setExitPrompt(null)}
                  className="min-h-11 rounded-xl border border-[#3d3000] px-3 py-2 text-sm font-semibold text-[#D4AF37] active:bg-[#1a1400]"
                >
                  {exitPrompt.cancelLabel}
                </button>
                <button
                  type="button"
                  onClick={confirmExit}
                  className={`min-h-11 rounded-xl px-3 py-2 text-sm font-semibold active:opacity-80 ${
                    exitPrompt.danger
                      ? "border border-rose-500/70 bg-rose-950 text-rose-100"
                      : "bg-[#D4AF37] text-black"
                  }`}
                >
                  {exitPrompt.confirmLabel}
                </button>
              </div>
            )}
          </section>
        </div>
      )}
    </SessionExitContext.Provider>
  );
}
