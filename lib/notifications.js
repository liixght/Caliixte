export async function registerReminderServiceWorker() {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) return null;
  try {
    return await navigator.serviceWorker.register("/sw.js");
  } catch {
    return null;
  }
}

export function notificationsSupported() {
  return typeof window !== "undefined" && "Notification" in window;
}

export async function ensureNotificationPermission() {
  if (!notificationsSupported()) return "unsupported";
  if (Notification.permission === "granted") return "granted";
  if (Notification.permission === "denied") return "denied";
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission || "default";
  }
}

export async function showLocalNotification(title, options = {}) {
  if (!notificationsSupported()) return false;
  if (Notification.permission !== "granted") return false;
  try {
    const registration = await registerReminderServiceWorker();
    if (registration && typeof registration.showNotification === "function") {
      await registration.showNotification(title, {
        icon: "/icons/icon-192.png",
        badge: "/icons/icon-192.png",
        ...options,
      });
      return true;
    }
  } catch {}
  try {
    // Fallback for contexts where SW notifications aren't available.
    new Notification(title, options);
    return true;
  } catch {
    return false;
  }
}
