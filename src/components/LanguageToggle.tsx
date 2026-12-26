"use client";

import { Languages } from "lucide-react";
import { useLocale, toggleLocale } from "@/lib/i18n/context";

export function LanguageToggle() {
  const { locale, setLocale, t } = useLocale();
  return (
    <button
      type="button"
      onClick={() => setLocale(toggleLocale(locale))}
      aria-label={t("header.language")}
      title={t("header.language")}
      className="h-10 min-w-10 px-2.5 grid grid-flow-col items-center gap-1.5 rounded-full border border-border bg-surface hover:border-accent active:scale-95 transition"
    >
      <Languages size={16} />
      <span
        key={locale}
        style={{ animation: "var(--animate-fade-in)" }}
        className="text-xs font-extrabold tracking-wider uppercase"
      >
        {locale === "ar" ? "EN" : "ع"}
      </span>
    </button>
  );
}
