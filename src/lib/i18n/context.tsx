"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { LOCALES, messages, type Locale, type MessageKey } from "./messages";

const KEY = "zajil:locale";

type Ctx = {
  locale: Locale;
  setLocale: (l: Locale) => void;
  t: (key: MessageKey, vars?: Record<string, string | number>) => string;
};

const LocaleCtx = createContext<Ctx | null>(null);

function detectInitialLocale(): Locale {
  if (typeof window === "undefined") return "ar";
  const stored = window.localStorage.getItem(KEY);
  if (stored === "ar" || stored === "en") return stored;
  const nav = window.navigator.language?.toLowerCase() ?? "";
  return nav.startsWith("ar") ? "ar" : nav.startsWith("en") ? "en" : "ar";
}

function applyHtmlLocale(locale: Locale) {
  if (typeof document === "undefined") return;
  const html = document.documentElement;
  html.setAttribute("lang", locale);
  html.setAttribute("dir", locale === "ar" ? "rtl" : "ltr");
}

function interpolate(template: string, vars?: Record<string, string | number>): string {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (_, k) => (k in vars ? String(vars[k]) : `{${k}}`));
}

export function LocaleProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("ar");

  useEffect(() => {
    const initial = detectInitialLocale();
    setLocaleState(initial);
    applyHtmlLocale(initial);
  }, []);

  const setLocale = useCallback((l: Locale) => {
    setLocaleState(l);
    applyHtmlLocale(l);
    try {
      window.localStorage.setItem(KEY, l);
    } catch {}
  }, []);

  const t = useCallback(
    (key: MessageKey, vars?: Record<string, string | number>) =>
      interpolate(messages[locale][key] ?? key, vars),
    [locale],
  );

  const value = useMemo(() => ({ locale, setLocale, t }), [locale, setLocale, t]);

  return <LocaleCtx.Provider value={value}>{children}</LocaleCtx.Provider>;
}

export function useLocale(): Ctx {
  const ctx = useContext(LocaleCtx);
  if (!ctx) throw new Error("useLocale must be used inside LocaleProvider");
  return ctx;
}

export function toggleLocale(current: Locale): Locale {
  return current === "ar" ? "en" : "ar";
}

export { LOCALES };
export type { Locale };
