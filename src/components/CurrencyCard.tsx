"use client";

import { useState } from "react";
import type { ChangeDirection, Currency } from "@/lib/types";
import { formatInt } from "@/lib/utils";
import { useLocale } from "@/lib/i18n/context";

export function CurrencyCard({
  currency,
  priceInSdg,
  buyPriceInSdg,
  index,
  onSelect,
}: {
  currency: Currency;
  priceInSdg: number;
  buyPriceInSdg?: number;
  change: ChangeDirection;
  index: number;
  onSelect?: (code: string) => void;
}) {
  const { locale, t } = useLocale();
  const displayName = locale === "ar" ? currency.nameAr : currency.name;
  const [pressed, setPressed] = useState(false);

  const alignText = locale === "ar" ? "text-right" : "text-left";

  return (
    <button
      type="button"
      onClick={() => { setPressed(true); setTimeout(() => onSelect?.(currency.code), 180); }}
      aria-live="polite"
      style={{
        animation: "var(--animate-fade-up)",
        animationDelay: `${0.05 + index * 0.03}s`,
        opacity: 0,
        transform: pressed ? "scale(0.96)" : undefined,
        transition: "transform 180ms ease, border-color 200ms ease",
      }}
      className={`group relative overflow-hidden ${alignText} w-full rounded-2xl p-4 border bg-surface ${
        pressed ? "border-accent bg-accent/10" : "border-border hover:border-accent/60"
      }`}
    >
      <div>
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-xl leading-none shrink-0">{currency.flag}</span>
          <div className="font-display font-extrabold text-sm sm:text-base leading-tight truncate text-text">
            {displayName}
          </div>
        </div>
        <div className="text-[10px] tracking-[0.15em] text-text2 mt-1 font-mono ps-8">
          {currency.code}
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 tnum">
        {buyPriceInSdg != null ? (
          <div className="min-w-0">
            <div className="text-[10px] font-bold text-text2">{t("price.buy")}</div>
            <div className="font-display font-bold text-sm sm:text-lg leading-tight text-text2 whitespace-nowrap">
              <span className="num">{formatInt(buyPriceInSdg, locale)}</span>
              <span className="text-[10px] font-body font-normal ms-1">{t("hero.unit")}</span>
            </div>
          </div>
        ) : null}
        <div className={`min-w-0 ${buyPriceInSdg != null ? "border-s border-border ps-2" : ""}`}>
          <div className="text-[10px] font-bold text-text2">{t("price.sell")}</div>
          <div
            className={`font-display font-extrabold text-base sm:text-xl leading-tight whitespace-nowrap transition-colors ${
              pressed ? "text-accent" : "text-text"
            }`}
          >
            <span className="num">{formatInt(priceInSdg, locale)}</span>
            <span className="text-[10px] font-body font-normal text-text2 ms-1">{t("hero.unit")}</span>
          </div>
        </div>
      </div>
    </button>
  );
}
