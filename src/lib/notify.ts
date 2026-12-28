export type NotifyPrefs = { up: boolean; down: boolean };

const PREFS_KEY = "zajil-notify-prefs";
const LAST_KEY = "zajil-notify-last-sell";

export function loadNotifyPrefs(): NotifyPrefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (raw) return { up: false, down: false, ...JSON.parse(raw) };
  } catch {}
  return { up: false, down: false };
}

export function saveNotifyPrefs(p: NotifyPrefs) {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(p));
  } catch {}
}

export function loadLastSell(): number | null {
  try {
    const v = Number(localStorage.getItem(LAST_KEY));
    return Number.isFinite(v) && v > 0 ? v : null;
  } catch {
    return null;
  }
}

export function saveLastSell(v: number) {
  try {
    localStorage.setItem(LAST_KEY, String(v));
  } catch {}
}

export async function showPriceNotification(title: string, body: string, tag: string) {
  if (!("Notification" in window) || Notification.permission !== "granted") return;
  const options: NotificationOptions = {
    body,
    tag,
    icon: "/icon-192.svg",
    badge: "/icon-192.svg",
    dir: "rtl",
    lang: "ar",
  };
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    if (reg) {
      await reg.showNotification(title, options);
      return;
    }
  } catch {}
  try {
    new Notification(title, options);
  } catch {}
}

export const VAPID_PUBLIC_KEY =
  "BLOdbYoTSVnTJYWi9gvVB6XhsWFoc092_GZ6hVwPd1r4dGNAVt6VOQUIe1RiA7pWHAw42RGs8mVn0BjokNTL13k";

function urlBase64ToUint8Array(base64: string): Uint8Array {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const b64 = (base64 + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(b64);
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

// Register this device for server push so price alerts arrive even when
// the app is closed. Safe to call repeatedly; prefs sync to the server.
export async function syncPushSubscription(input: NotifyPrefs): Promise<boolean> {
  // Single on/off switch: any legacy one-direction pref means enabled, and
  // enabled always covers both increase and decrease.
  const on = input.up || input.down;
  const prefs: NotifyPrefs = { up: on, down: on };
  try {
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) return false;
    if (!("Notification" in window) || Notification.permission !== "granted") return false;
    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (!sub && on) {
      sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY) as BufferSource,
      });
    }
    if (!sub) return false;
    const res = await fetch("/api/push/subscribe", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ subscription: sub.toJSON(), prefs }),
    });
    return res.ok;
  } catch {
    return false;
  }
}
