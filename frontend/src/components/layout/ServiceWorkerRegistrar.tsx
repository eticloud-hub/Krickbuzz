"use client";

import { useEffect } from "react";

/**
 * Registers the PWA service worker (/sw.js) safely on mount.
 */
export function ServiceWorkerRegistrar() {
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!("serviceWorker" in navigator)) return;
    if (!window.isSecureContext) return;

    navigator.serviceWorker
      .register("/sw.js", { scope: "/" })
      .catch(() => {
        // Ignore registration errors in unsupported dev contexts
      });
  }, []);

  return null;
}
