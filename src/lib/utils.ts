import type { Locale } from "./i18n/messages";

export function cn(...xs: Array<string | false | null | undefined>): string {
  return xs.filter(Boolean).join(" ");
}

const priceFmt = new Intl.NumberFormat("ar-EG-u-nu-arab", { maximumFractionDigits: 2, minimumFractionDigits: 0 });
const intFmt = new Intl.NumberFormat("ar-EG-u-nu-arab");

export function formatPrice(n: number): string {
  if (!Number.isFinite(n)) return "—";
  return priceFmt.format(n);
}

export function formatInt(n: number): string {
  if (!Number.isFinite(n)) return "—";
  return intFmt.format(Math.round(n));
}

export function formatTime(ts: number, locale: Locale = "ar"): string {
  const tag = locale === "ar" ? "ar-EG-u-nu-arab" : "en-US-u-nu-arab";
  return new Date(ts).toLocaleTimeString(tag, { hour: "2-digit", minute: "2-digit" });
}

export function formatDate(ts: number, locale: Locale = "ar"): string {
  const tag = locale === "ar" ? "ar-EG-u-nu-arab" : "en-US-u-nu-arab";
  return new Date(ts).toLocaleDateString(tag, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

type RelMsgs = { now: string; min: string; hour: string; day: string };

export function formatRelative(ts: number, m: RelMsgs): string {
  const diff = Date.now() - ts;
  const mins = Math.round(diff / 60000);
  if (mins < 1) return m.now;
  if (mins < 60) return m.min.replace("{n}", intFmt.format(mins));
  const h = Math.round(mins / 60);
  if (h < 24) return m.hour.replace("{n}", intFmt.format(h));
  const d = Math.round(h / 24);
  return m.day.replace("{n}", intFmt.format(d));
}
