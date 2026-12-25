"use client";

import { useCallback, useSyncExternalStore } from "react";

const ALERTS_STORAGE_KEY = "cricbuzz_wicket_alerts_v1";
const listeners = new Set<() => void>();

function emitChange() {
  for (const listener of listeners) {
    listener();
  }
}

function subscribe(callback: () => void): () => void {
  listeners.add(callback);
  const onStorage = (event: StorageEvent) => {
    if (event.key === ALERTS_STORAGE_KEY || event.key === null) {
      callback();
    }
  };
  if (typeof window !== "undefined") {
    window.addEventListener("storage", onStorage);
  }
  return () => {
    listeners.delete(callback);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", onStorage);
    }
  };
}

function getClientSnapshot(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const raw = window.localStorage.getItem(ALERTS_STORAGE_KEY);
    if (raw === null) return false;
    return raw === "true";
  } catch {
    return false;
  }
}

function getServerSnapshot(): boolean {
  return false;
}

export function setWicketAlertsEnabled(enabled: boolean): void {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(ALERTS_STORAGE_KEY, String(enabled));
    } catch {
      // Ignore storage quota or privacy errors
    }
  }
  emitChange();
}

/**
 * Shared client-side preference for wicket push alerts, synchronized across
 * the More menu switch and the Live Match bell button without hydration mismatches.
 */
export function useWicketAlerts() {
  const enabled = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot
  );

  const toggle = useCallback(() => {
    setWicketAlertsEnabled(!getClientSnapshot());
  }, []);

  const setEnabled = useCallback((next: boolean) => {
    setWicketAlertsEnabled(next);
  }, []);

  return { enabled, toggle, setEnabled };
}
