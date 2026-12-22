// Install-first onboarding decisions. Kept pure so they can be tested without
// a browser; components/InstallGate.js owns the browser prompt and storage.

export const INSTALL_CHOICE_KEY = "caliixte.install-choice";
export const INSTALL_CHOICE_WEB = "web";

// A returning athlete may have stopped partway through onboarding. Any of
// these fields means they already started, so do not put the install screen
// back in front of them. (The persisted store has no other fields until an
// onboarding choice is made.)
export function hasExistingProfile(athlete) {
  if (!athlete) return false;
  return Boolean(
    athlete.onboardedAt ||
      (typeof athlete.name === "string" && athlete.name.trim()) ||
      athlete.sex ||
      athlete.goal,
  );
}

export function shouldShowInstallGate({
  standalone = false,
  choice = null,
  athlete = null,
} = {}) {
  if (standalone) return false;
  if (choice === INSTALL_CHOICE_WEB) return false;
  return !hasExistingProfile(athlete);
}

export function getInstallPlatform({
  userAgent = "",
  platform = "",
  maxTouchPoints = 0,
} = {}) {
  const ua = String(userAgent);
  const plat = String(platform);
  // iPadOS reports a Mac desktop UA; touch points reveal it is an iPad.
  if (
    /iPhone|iPad|iPod/i.test(ua) ||
    (/Mac/i.test(plat || ua) && Number(maxTouchPoints) > 1)
  ) {
    return "ios";
  }
  if (/Android/i.test(ua)) return "android";
  if (/Macintosh|Mac OS X/i.test(ua) || /Mac/i.test(plat)) return "mac";
  if (/Windows/i.test(ua)) return "windows";
  return "other";
}

// Short, platform-specific manual steps. Chromium browsers with a captured
// install prompt can skip straight to their native dialog; this is the
// fallback for iOS, unsupported browsers, and a dismissed native prompt.
export function getInstallGuidance(platform, appName = "Caliixte") {
  switch (platform) {
    case "ios":
      return {
        title: "Install on iPhone or iPad",
        steps: [
          `Open ${appName} in Safari, if you aren’t already there.`,
          "Tap Share, then scroll down and tap Add to Home Screen.",
          `Tap Add, then open ${appName} from your Home Screen.`,
        ],
      };
    case "android":
      return {
        title: "Install on Android",
        steps: [
          `If an Install ${appName} button appears above, tap it and confirm the browser’s prompt.`,
          "If no prompt appears, open the browser menu (⋮) and choose Install app or Add to Home screen.",
          `Open ${appName} from your Home screen.`,
        ],
      };
    case "mac":
      return {
        title: "Install on your Mac",
        steps: [
          "In Safari, choose File → Add to Dock… and click Add.",
          "In Chrome or Edge, click the install icon in the address bar, or open the menu and choose Install app.",
          `If your browser has no install option, open ${appName} in Safari or Chrome instead.`,
        ],
      };
    case "windows":
      return {
        title: "Install on your PC",
        steps: [
          `If an Install ${appName} button appears above, tap it and confirm the browser’s prompt.`,
          `Otherwise click the install icon in the address bar, or open the menu and choose Install ${appName} / Install this site as an app.`,
          `Launch ${appName} from the Start menu or your desktop.`,
        ],
      };
    default:
      return {
        title: `Install ${appName}`,
        steps: [
          `Open ${appName} in Chrome, Edge or Safari.`,
          "Choose Install app from the browser menu, or use the install icon in the address bar.",
          `Launch ${appName} from your Home screen, apps list or desktop.`,
        ],
      };
  }
}
