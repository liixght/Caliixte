import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

test("PWA manifest metadata and maskable icon are complete", () => {
  const source = fs.readFileSync(new URL("../app/manifest.js", import.meta.url), "utf8");
  assert.match(source, /id:\s*"\/"/);
  assert.match(source, /scope:\s*"\/"/);
  assert.match(source, /lang:\s*"en"/);
  assert.match(source, /icon-maskable-512\.png/);
  assert.equal(fs.existsSync(new URL("../public/icons/icon-maskable-512.png", import.meta.url)), true);
});

test("service worker has navigation, static asset, activation, and notification handling", () => {
  const source = fs.readFileSync(new URL("../public/sw.js", import.meta.url), "utf8");
  assert.match(source, /const CACHE_NAME = "caliixte-shell-v2"/);
  assert.match(source, /request\.mode === "navigate"/);
  assert.match(source, /url\.pathname\.startsWith\("\/_next\/static\/"\)/);
  assert.match(source, /self\.clients\.claim/);
  assert.match(source, /notificationclick/);
  assert.match(source, /SKIP_WAITING/);
  for (const route of ["/skills", "/fitness", "/profile", "/progression"]) {
    assert.match(source, new RegExp(`\\"${route}\\"`));
  }
});

test("offline banner is informative and does not force navigation", () => {
  const source = fs.readFileSync(new URL("../components/OfflineStatusBanner.js", import.meta.url), "utf8");
  assert.match(source, /Currently offline/);
  assert.match(source, /Go online to refresh/);
  assert.match(source, /relative z-\[55\]/);
  assert.match(source, /addEventListener\("offline"/);
  assert.match(source, /addEventListener\("online"/);
  assert.doesNotMatch(source, /location\.reload/);
});

test("in-app update banner requires explicit activation", () => {
  const source = fs.readFileSync(new URL("../components/UpdateReadyBanner.js", import.meta.url), "utf8");
  assert.match(source, /Update ready/);
  assert.match(source, /SKIP_WAITING/);
  assert.match(source, /controllerchange/);
});
