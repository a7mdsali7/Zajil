import type { Locale } from "./i18n/messages";

export function cn(...xs: Array<string | false | null | undefined>): string {
  return xs.filter(Boolean).join(" ");
}

// Numerals follow the UI language: Arabic-Indic (٠١٢٣) in Arabic,
// Latin (0123) in English.
const priceFmtAr = new Intl.NumberFormat("ar-EG-u-nu-arab", { maximumFractionDigits: 2, minimumFractionDigits: 0 });
const priceFmtEn = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2, minimumFractionDigits: 0 });
const intFmtAr = new Intl.NumberFormat("ar-EG-u-nu-arab");
const intFmtEn = new Intl.NumberFormat("en-US");

export function formatPrice(n: number, locale: Locale = "ar"): string {
  if (!Number.isFinite(n)) return "—";
  return (locale === "ar" ? priceFmtAr : priceFmtEn).format(n).replace(/٬/g, ",");
}

export function formatInt(n: number, locale: Locale = "ar"): string {
  if (!Number.isFinite(n)) return "—";
  return (locale === "ar" ? intFmtAr : intFmtEn).format(Math.round(n)).replace(/٬/g, ",");
}

export function formatTime(ts: number, locale: Locale = "ar"): string {
  const tag = locale === "ar" ? "ar-EG-u-nu-arab" : "en-US";
  return new Date(ts).toLocaleTimeString(tag, { hour: "2-digit", minute: "2-digit" });
}

export function formatDate(ts: number, locale: Locale = "ar"): string {
  const tag = locale === "ar" ? "ar-EG-u-nu-arab" : "en-US";
  return new Date(ts).toLocaleDateString(tag, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

type RelMsgs = { now: string; min: string; hour: string; day: string };

export function formatRelative(ts: number, m: RelMsgs, locale: Locale = "ar"): string {
  const fmt = locale === "ar" ? intFmtAr : intFmtEn;
  const diff = Date.now() - ts;
  const mins = Math.round(diff / 60000);
  if (mins < 1) return m.now;
  if (mins < 60) return m.min.replace("{n}", fmt.format(mins));
  const h = Math.round(mins / 60);
  if (h < 24) return m.hour.replace("{n}", fmt.format(h));
  const d = Math.round(h / 24);
  return m.day.replace("{n}", fmt.format(d));
}
