"use client";

import "./globals.css";
import { useEffect } from "react";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import BrandMark from "@/components/BrandMark";
import { APP_NAME } from "@/config";

export default function GlobalError({ error, retry, reset }) {
  useEffect(() => {
    console.error(error);
    try {
      const raw = window.localStorage.getItem("athlete-profile-v1");
      const parsed = raw ? JSON.parse(raw) : null;
      const theme = parsed?.state?.theme === "light" ? "light" : "dark";
      document.documentElement.dataset.theme = theme;
    } catch {
      document.documentElement.dataset.theme = "dark";
    }
  }, [error]);

  function handleRetry() {
    if (typeof retry === "function") {
      retry();
    } else if (typeof reset === "function") {
      reset();
    } else {
      window.location.reload();
    }
  }

  return (
    <html lang="en">
      <head>
        <title>{`${APP_NAME} — Recovery`}</title>
      </head>
      <body
        className={`${GeistSans.variable} ${GeistMono.variable} antialiased`}
      >
        <main className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center px-6 py-12">
          <div className="rounded-3xl border border-[#2a2000] bg-[#0d0900] p-6">
            <div className="flex items-center gap-3">
              <BrandMark size={36} />
              <p className="font-display text-xs font-bold uppercase tracking-[0.2em] text-[#D4AF37]">
                {APP_NAME}
              </p>
            </div>

            <h1 className="mt-6 text-2xl font-bold text-white">
              Something went wrong
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#b8a060]">
              The app encountered an unexpected error. Restarting will reload the
              interface without clearing your saved training data.
            </p>

            <div className="mt-6 space-y-2.5">
              <button
                type="button"
                onClick={handleRetry}
                className="min-h-12 w-full rounded-xl bg-[#D4AF37] px-4 py-3 text-sm font-semibold text-black transition active:scale-[0.99]"
              >
                Try again
              </button>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="min-h-12 w-full rounded-xl border border-[#3d3000] px-4 py-3 text-sm font-semibold text-[#b8a060] transition active:bg-[#1a1400]"
              >
                Reload {APP_NAME}
              </button>
            </div>
          </div>
        </main>
      </body>
    </html>
  );
}
