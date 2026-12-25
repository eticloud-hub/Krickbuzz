import { ApiError, api } from "@/lib/api/client";

export interface PushToggleResult {
  ok: boolean;
  enabled: boolean;
  message: string;
}

/**
 * Converts a URL-safe base64 VAPID public key into a Uint8Array backed by ArrayBuffer
 * for PushManager.subscribe({ applicationServerKey }).
 */
export function urlBase64ToUint8Array(
  base64String: string
): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding)
    .replace(/-/g, "+")
    .replace(/_/g, "/");

  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

function isWebPushSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window
  );
}

export async function subscribeToWicketPush(
  token?: string | null
): Promise<PushToggleResult> {
  if (typeof window === "undefined") {
    return {
      ok: false,
      enabled: false,
      message: "Push notifications are only available in the browser.",
    };
  }

  if (!window.isSecureContext) {
    return {
      ok: false,
      enabled: false,
      message:
        "Web Push requires HTTPS or localhost. Open via localhost:3000 to enable push alerts.",
    };
  }

  if (!isWebPushSupported()) {
    return {
      ok: false,
      enabled: false,
      message: "This browser does not support Web Push notifications.",
    };
  }

  try {
    const permission = await Notification.requestPermission();
    if (permission !== "granted") {
      return {
        ok: false,
        enabled: false,
        message:
          permission === "denied"
            ? "Notifications are blocked in your browser settings. Please allow them to receive wicket alerts."
            : "Notification permission was dismissed.",
      };
    }

    await navigator.serviceWorker.register("/sw.js", { scope: "/" });
    const registration = await navigator.serviceWorker.ready;

    let vapidKey: string | null = null;
    try {
      const keyRes = await api.getVapidPublicKey(token);
      vapidKey = keyRes?.publicKey ?? keyRes?.vapidPublicKey ?? null;
    } catch (err) {
      if (err instanceof ApiError && (err.status === 404 || err.status === 501 || err.status === 503)) {
        return {
          ok: false,
          enabled: false,
          message:
            "VAPID push keys aren't configured on the backend server yet.",
        };
      }
      return {
        ok: false,
        enabled: false,
        message:
          err instanceof ApiError
            ? `Could not fetch VAPID key: ${err.message}`
            : "Unable to reach the push server. Check backend connectivity.",
      };
    }

    if (!vapidKey || !vapidKey.trim()) {
      return {
        ok: false,
        enabled: false,
        message:
          "VAPID public key is empty. Configure VAPID_PUBLIC_KEY in backend/.env.",
      };
    }

    const existing = await registration.pushManager.getSubscription();
    const subscription =
      existing ??
      (await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidKey.trim()),
      }));

    await api.subscribePush(subscription.toJSON(), token);

    return {
      ok: true,
      enabled: true,
      message: "Wicket Web Push alerts enabled!",
    };
  } catch (err) {
    return {
      ok: false,
      enabled: false,
      message:
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Failed to enable Web Push alerts.",
    };
  }
}

export async function unsubscribeFromWicketPush(
  token?: string | null
): Promise<PushToggleResult> {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) {
    return {
      ok: true,
      enabled: false,
      message: "Wicket push alerts turned off.",
    };
  }

  try {
    const registration = await navigator.serviceWorker.getRegistration("/");
    const subscription = await registration?.pushManager.getSubscription();

    if (subscription) {
      const endpoint = subscription.endpoint;
      await subscription.unsubscribe();
      try {
        await api.unsubscribePush(endpoint, token);
      } catch {
        // Local unsubscribe already succeeded; ignore network/404 cleanup failures
      }
    }

    return {
      ok: true,
      enabled: false,
      message: "Wicket Web Push alerts turned off.",
    };
  } catch (err) {
    return {
      ok: false,
      enabled: false,
      message:
        err instanceof Error
          ? err.message
          : "Turned off locally, but failed to unsubscribe cleanly.",
    };
  }
}
