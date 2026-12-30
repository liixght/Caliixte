"use client";

import { useEffect } from "react";
import Link from "next/link";
import BrandMark from "@/components/BrandMark";
import { APP_NAME } from "@/config";

export default function ErrorPage({ error, retry, reset }) {
  useEffect(() => {
    console.error(error);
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
    <main className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center px-6 py-12">
      <div className="rounded-3xl border border-[#2a2000] bg-[#0d0900] p-6">
        <div className="flex items-center gap-3">
          <BrandMark size={36} />
          <p className="font-display text-xs font-bold uppercase tracking-[0.2em] text-[#D4AF37]">
            {APP_NAME}
          </p>
        </div>

        <h1 className="mt-6 text-2xl font-bold text-white">
          Something hit a snag
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[#b8a060]">
          This screen ran into an unexpected error. Your saved workouts, sets,
          and progress are still safe on this device.
        </p>

        <div className="mt-6 space-y-2.5">
          <button
            type="button"
            onClick={handleRetry}
            className="min-h-12 w-full rounded-xl bg-[#D4AF37] px-4 py-3 text-sm font-semibold text-black transition active:scale-[0.99]"
          >
            Try again
          </button>
          <Link
            href="/"
            className="flex min-h-12 w-full items-center justify-center rounded-xl border border-[#3d3000] px-4 py-3 text-sm font-semibold text-[#b8a060] transition active:bg-[#1a1400]"
          >
            Back to Strength
          </Link>
        </div>
      </div>
    </main>
  );
}
