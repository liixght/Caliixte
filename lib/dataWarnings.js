// Coach-provided data is the source of truth. A malformed entry must never take
// down the whole app — report it once, then let the UI fall back to a safe
// default. These helpers are the only place data modules should complain.

const reported = new Set();

export function reportDataIssue(scope, message) {
  const text = `[${scope}] ${message}`;
  if (reported.has(text)) return;
  reported.add(text);
  if (typeof console !== "undefined" && typeof console.warn === "function") {
    console.warn(`${text} — using fallback.`);
  }
}

export function asArray(value) {
  return Array.isArray(value) ? value : [];
}
