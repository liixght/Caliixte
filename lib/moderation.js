// Name moderation.
//
// Pure and store-agnostic on purpose: the same rule has to run on the client
// today and inside the future Supabase layer (a CHECK constraint or an Edge
// Function) without being rewritten. A client check is UX — it keeps honest
// typos out of the store. It is NOT a control: localStorage is editable from
// devtools, so enforcement belongs on the server once there is one.
//
// Convention: this returns a result object, never throws, so callers can show
// the reason without a try/catch.

import profanity from "allprofanity";

const profanitylist = ['dih', 'bumbum', 'nyash', 'bigdih', 'cana', 'balls', 'bigballs', 'smellydih', 'booty'];

profanity.add(profanitylist);


export const NAME_MAX_LENGTH = 60;

const MESSAGES = {
  empty: "Enter a name to continue.",
  "too-long": `Keep it under ${NAME_MAX_LENGTH} characters.`,
  profanity: "Nope, can't use that name 🤨",
};

/**
 * @param {unknown} raw
 * @returns {{ ok: true, name: string } | { ok: false, reason: string, message: string }}
 */
export function validateAthleteName(raw) {
  const name = typeof raw === "string" ? raw.trim() : "";

  if (!name) return fail("empty");
  if (name.length > NAME_MAX_LENGTH) return fail("too-long");
  if (profanity.check(name)) return fail("profanity");

  return { ok: true, name };
}

function fail(reason) {
  return { ok: false, reason, message: MESSAGES[reason] };
}
