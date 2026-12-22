import test from "node:test";
import assert from "node:assert/strict";

import {
  getInstallGuidance,
  getInstallPlatform,
  hasExistingProfile,
  INSTALL_CHOICE_WEB,
  shouldShowInstallGate,
} from "../lib/install.js";

test("install gate greets only new browser visitors", () => {
  assert.equal(shouldShowInstallGate(), true);
  assert.equal(
    shouldShowInstallGate({
      athlete: { name: "", sex: null, goal: null, onboardedAt: null },
    }),
    true,
  );
});

test("install gate stays out of the installed app and respects the web choice", () => {
  assert.equal(shouldShowInstallGate({ standalone: true }), false);
  assert.equal(
    shouldShowInstallGate({ choice: INSTALL_CHOICE_WEB }),
    false,
    "Use on the web instead should survive a reload",
  );
});

test("returning or partway-through athletes are not sent back to install", () => {
  assert.equal(hasExistingProfile({ onboardedAt: 123 }), true);
  assert.equal(hasExistingProfile({ name: "Temi" }), true);
  assert.equal(hasExistingProfile({ sex: "male" }), true);
  assert.equal(hasExistingProfile({ goal: { presetId: "muscle-up" } }), true);
  assert.equal(
    shouldShowInstallGate({
      athlete: { name: "Temi", onboardedAt: 123 },
    }),
    false,
  );
  assert.equal(
    shouldShowInstallGate({ athlete: { name: "   " } }),
    true,
    "whitespace alone is not a saved profile",
  );
});

test("install guidance is chosen per platform", () => {
  const ua = (userAgent, rest = {}) =>
    getInstallPlatform({ userAgent, ...rest });

  assert.equal(ua("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)"), "ios");
  assert.equal(
    ua("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", {
      platform: "MacIntel",
      maxTouchPoints: 5,
    }),
    "ios",
  );
  assert.equal(ua("Mozilla/5.0 (Linux; Android 15; Pixel 9)"), "android");
  assert.equal(
    ua("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", {
      platform: "MacIntel",
      maxTouchPoints: 0,
    }),
    "mac",
  );
  assert.equal(ua("Mozilla/5.0 (Windows NT 10.0; Win64; x64)"), "windows");
  assert.equal(ua("Mozilla/5.0 (X11; Linux x86_64)"), "other");

  for (const platform of ["ios", "android", "mac", "windows", "other"]) {
    const guidance = getInstallGuidance(platform, "Caliixte");
    assert.ok(guidance.title, `${platform} needs a title`);
    assert.equal(guidance.steps.length, 3, `${platform} needs three short steps`);
    assert.ok(guidance.steps.every((step) => step.length > 10));
  }
  assert.match(getInstallGuidance("ios", "Caliixte").steps[1], /Add to Home Screen/);
  assert.match(getInstallGuidance("mac", "Caliixte").steps[0], /Add to Dock/);
  assert.match(getInstallGuidance("android", "Caliixte").steps[0], /Install Caliixte/);
});
