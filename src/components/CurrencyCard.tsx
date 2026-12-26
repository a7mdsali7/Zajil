"use client";

import { useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";
import type { ChangeDirection, Currency } from "@/lib/types";
import { formatInt } from "@/lib/utils";
import { useToast } from "./Toast";
import { useLocale } from "@/lib/i18n/context";

const COPIED_MS = 1100;

export function CurrencyCard({
  currency,
  priceInSdg,
  buyPriceInSdg,
  index,
}: {
  currency: Currency;
  priceInSdg: number;
  buyPriceInSdg?: number;
  change: ChangeDirection;
  index: number;
}) {
  const { show } = useToast();
  const { locale, t } = useLocale();
  const displayName = locale === "ar" ? currency.nameAr : currency.name;

  const [copied, setCopied] = useState(false);
  const resetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (resetTimer.current) clearTimeout(resetTimer.current);
    },
    [],
  );

  async function copy() {
    try {
      await navigator.clipboard.writeText(String(Math.round(priceInSdg)));
      setCopied(false);
      // next frame → re-trigger animation when tapped again during window
      requestAnimationFrame(() => setCopied(true));
      if (resetTimer.current) clearTimeout(resetTimer.current);
      resetTimer.current = setTimeout(() => setCopied(false), COPIED_MS);
    } catch {
      show(t("hero.copyFailed"), "error");
    }
  }

  const alignText = locale === "ar" ? "text-right" : "text-left";

  return (
    <button
      type="button"
      onClick={copy}
      aria-live="polite"
      style={{
        animation: copied
          ? "var(--animate-card-copied), var(--animate-card-flash)"
          : "var(--animate-fade-up)",
        animationDelay: copied ? "0s, 0s" : `${0.05 + index * 0.03}s`,
        opacity: copied ? 1 : 0,
      }}
      className={`group relative overflow-hidden ${alignText} w-full rounded-2xl p-4 border bg-surface transition-colors duration-200 ${
        copied
          ? "border-accent bg-accent/5"
          : "border-border hover:border-accent/60"
      }`}
    >
      {/* Copied overlay — monospace stamp + check, slides in from edge */}
      <div
        aria-hidden={!copied}
        className={`pointer-events-none absolute top-2.5 ${
          locale === "ar" ? "left-2.5" : "right-2.5"
        } transition-all duration-300 ${
          copied ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-1"
        }`}
      >
        <span className="inline-flex items-center gap-1 rounded-full bg-accent text-white px-2 py-0.5 font-mono text-[10px] tracking-[0.22em] uppercase shadow-lg shadow-accent/30">
          <Check size={10} strokeWidth={3} />
          {t("card.copiedShort")}
        </span>
      </div>

      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-xl">{currency.flag}</span>
          <div className="min-w-0">
            <div className="font-display font-extrabold text-base sm:text-lg leading-tight truncate text-text">
              {displayName}
            </div>
            <div className="text-[10px] tracking-[0.15em] text-text2 mt-0.5 font-mono">
              {currency.code}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-3 flex items-baseline gap-1.5 tnum">
        <span
          className={`font-display font-extrabold text-2xl transition-colors ${
            copied ? "text-accent" : "text-text"
          }`}
        >
          {formatInt(priceInSdg, locale)}
        </span>
        <span className="text-xs text-text2">{t("hero.unit")}</span>
        <span className="text-[10px] font-bold text-text2">{t("price.sell")}</span>
      </div>
      {buyPriceInSdg != null ? (
        <div className="mt-1 flex items-baseline gap-1.5 tnum text-text2">
          <span className="text-[10px] font-bold">{t("price.buy")}</span>
          <span className="font-display font-bold text-base">{formatInt(buyPriceInSdg, locale)}</span>
          <span className="text-[10px]">{t("hero.unit")}</span>
        </div>
      ) : null}
    </button>
  );
}
