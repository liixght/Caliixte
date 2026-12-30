"use client";

import { useEffect, useState } from "react";

export default function OfflineStatusBanner() {
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    const updateStatus = () => setOffline(!navigator.onLine);
    updateStatus();
    window.addEventListener("online", updateStatus);
    window.addEventListener("offline", updateStatus);
    return () => {
      window.removeEventListener("online", updateStatus);
      window.removeEventListener("offline", updateStatus);
    };
  }, []);

  if (!offline) return null;

  return (
    <aside
      role="status"
      aria-live="polite"
      className="relative z-[55] mx-auto max-w-lg border-b border-amber-700/40 bg-amber-950/35 px-4 py-2 text-center text-xs font-medium text-amber-100"
    >
      Currently offline. Go online to refresh new content.
    </aside>
  );
}
