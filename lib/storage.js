"use client";

import { useSyncExternalStore } from "react";
import { createJSONStorage } from "zustand/middleware";

const memoryFallback = new Map();
const listeners = new Set();
let storageIssue = null; // null | "unavailable" | "quota" | "corrupt"

function notifyIssue(nextIssue) {
  if (!nextIssue || storageIssue === nextIssue) return;
  storageIssue = nextIssue;
  for (const listener of listeners) {
    listener();
  }
}

export function getStorageIssue() {
  return storageIssue;
}

export function subscribeStorageIssue(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useStorageIssue() {
  return useSyncExternalStore(
    subscribeStorageIssue,
    getStorageIssue,
    () => null,
  );
}

export function createSafeStorage(backend) {
  const resolveBackend = () => {
    if (backend !== undefined) return backend;
    if (typeof window === "undefined") return null;
    try {
      return window.localStorage;
    } catch {
      notifyIssue("unavailable");
      return null;
    }
  };

  return {
    getItem(name) {
      const store = resolveBackend();
      if (!store) return memoryFallback.get(name) ?? null;
      try {
        const raw = store.getItem(name);
        if (raw == null) return memoryFallback.get(name) ?? null;
        JSON.parse(raw);
        return raw;
      } catch (err) {
        notifyIssue(err instanceof SyntaxError ? "corrupt" : "unavailable");
        return memoryFallback.get(name) ?? null;
      }
    },

    setItem(name, value) {
      memoryFallback.set(name, value);
      const store = resolveBackend();
      if (!store) {
        if (typeof window !== "undefined") notifyIssue("unavailable");
        return;
      }
      try {
        store.setItem(name, value);
      } catch (err) {
        const isQuota =
          err &&
          typeof err === "object" &&
          ("name" in err &&
            (err.name === "QuotaExceededError" ||
              err.name === "NS_ERROR_DOM_QUOTA_REACHED"));
        notifyIssue(isQuota ? "quota" : "unavailable");
      }
    },

    removeItem(name) {
      memoryFallback.delete(name);
      const store = resolveBackend();
      if (!store) return;
      try {
        store.removeItem(name);
      } catch {
        notifyIssue("unavailable");
      }
    },
  };
}

export const safePersistStorage = createJSONStorage(() => createSafeStorage());
