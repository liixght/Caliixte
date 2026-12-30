"use client";

import { useEffect, useState } from "react";

export default function UpdateReadyBanner() {
  const [waitingWorker, setWaitingWorker] = useState(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (!("serviceWorker" in navigator)) return undefined;

    let registration = null;

    function watch(reg) {
      registration = reg;
      if (reg.waiting) setWaitingWorker(reg.waiting);

      reg.addEventListener("updatefound", () => {
        const installing = reg.installing;
        if (!installing) return;
        installing.addEventListener("statechange", () => {
          if (installing.state === "installed" && navigator.serviceWorker.controller) {
            setWaitingWorker(installing);
            setDismissed(false);
          }
        });
      });

      reg.update().catch(() => {});
    }

    navigator.serviceWorker.ready.then(watch).catch(() => {});

    return () => {
      registration = null;
    };
  }, []);

  function applyUpdate() {
    if (!waitingWorker) return;
    waitingWorker.postMessage({ type: "SKIP_WAITING" });
    let refreshed = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (refreshed) return;
      refreshed = true;
      window.location.reload();
    }, { once: true });
  }

  if (!waitingWorker || dismissed) return null;

  return (
    <aside
      role="status"
      aria-live="polite"
      className="fixed inset-x-0 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] z-[55] mx-auto w-[calc(100%-2rem)] max-w-lg rounded-2xl border border-[#D4AF37]/50 bg-[#1a1400] px-4 py-3 shadow-[0_16px_48px_rgba(0,0,0,0.55)]"
    >
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-white">Update ready</p>
          <p className="mt-0.5 text-xs leading-relaxed text-[#b8a060]">
            A newer version is ready when you want to install it.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          className="min-h-11 px-2 text-xs font-semibold text-[#b8a060]"
        >
          Later
        </button>
        <button
          type="button"
          onClick={applyUpdate}
          className="min-h-11 shrink-0 rounded-xl bg-[#D4AF37] px-3 text-xs font-bold text-black"
        >
          Update
        </button>
      </div>
    </aside>
  );
}
