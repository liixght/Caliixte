// Pure helpers for active session recovery. UI components must not infer
// stale-session thresholds or age logic locally.

export const STALE_FITNESS_SESSION_MS = 6 * 60 * 60 * 1000;

export function fitnessSessionAgeMs(run, nowMs = Date.now()) {
  if (!run || typeof run !== "object") return null;
  const startedAt = typeof run.startedAt === "string"
    ? Date.parse(run.startedAt)
    : Number.NaN;
  if (!Number.isFinite(startedAt) || !Number.isFinite(nowMs)) return null;
  return Math.max(0, nowMs - startedAt);
}

export function isStaleFitnessSession(run, nowMs = Date.now()) {
  const ageMs = fitnessSessionAgeMs(run, nowMs);
  return ageMs !== null && ageMs >= STALE_FITNESS_SESSION_MS;
}
