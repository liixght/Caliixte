"use client";

// Sends first-time visitors to /onboarding; returning athletes pass straight through.
// Children are held back until the persisted profile has hydrated so the
// Branch view never flashes before the redirect decision is made.

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAthleteStore, useAthleteHydrated } from "@/store/useAthleteStore";

export default function OnboardingGate({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const hydrated = useAthleteHydrated();
  const onboardedAt = useAthleteStore((s) => s.onboardedAt);
  const theme = useAthleteStore((s) => s.theme);

  const onOnboarding = pathname.startsWith("/onboarding");
  const needsRedirect = hydrated && !onboardedAt && !onOnboarding;

  useEffect(() => {
    document.documentElement.dataset.theme =
      theme === "light" ? "light" : "dark";
  }, [theme]);

  useEffect(() => {
    if (needsRedirect) router.replace("/onboarding");
  }, [needsRedirect, router]);

  if (!hydrated || needsRedirect) return null;
  return children;
}
