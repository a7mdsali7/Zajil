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
