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

      <div className="mt-3 grid grid-cols-2 gap-2 tnum">
        <div className="min-w-0">
          <div className="text-[10px] font-bold text-text2">{t("price.sell")}</div>
          <div
            className={`font-display font-extrabold text-xl sm:text-2xl leading-tight transition-colors ${
              copied ? "text-accent" : "text-text"
            }`}
          >
            <span className="num">{formatInt(priceInSdg, locale)}</span>
            <span className="text-[10px] font-body font-normal text-text2 ms-1">{t("hero.unit")}</span>
          </div>
        </div>
        {buyPriceInSdg != null ? (
          <div className="min-w-0 border-s border-border ps-2">
            <div className="text-[10px] font-bold text-text2">{t("price.buy")}</div>
            <div className="font-display font-bold text-lg sm:text-xl leading-tight text-text2">
              <span className="num">{formatInt(buyPriceInSdg, locale)}</span>
              <span className="text-[10px] font-body font-normal ms-1">{t("hero.unit")}</span>
            </div>
          </div>
        ) : null}
      </div>
    </button>
  );
}
