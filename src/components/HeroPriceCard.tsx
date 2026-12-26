"use client";

import { ArrowDown, ArrowUp, Copy } from "lucide-react";
import { formatInt, formatRelative } from "@/lib/utils";
import { useToast } from "./Toast";
import { useLocale } from "@/lib/i18n/context";

export function HeroPriceCard({
  bkUsd,
  bkUsdBuy,
  prevBkUsd,
  updatedAt,
}: {
  bkUsd: number;
  bkUsdBuy?: number;
  prevBkUsd: number | null;
  updatedAt: number;
}) {
  const { show } = useToast();
  const { t, locale } = useLocale();
  const delta = prevBkUsd != null ? bkUsd - prevBkUsd : 0;
  const dir: "up" | "down" | "same" = delta > 0.001 ? "up" : delta < -0.001 ? "down" : "same";
  const pct = prevBkUsd != null && prevBkUsd !== 0 ? (delta / prevBkUsd) * 100 : 0;
  const pctStr = `${pct > 0 ? "+" : pct < 0 ? "−" : ""}${Math.abs(pct).toFixed(2)}%`;

  const relative = formatRelative(updatedAt, {
    now: t("rel.now"),
    min: t("rel.min"),
    hour: t("rel.hour"),
    day: t("rel.day"),
  }, locale);

  async function copy() {
    try {
      await navigator.clipboard.writeText(String(Math.round(bkUsd)));
      show(t("hero.copied"), "success");
    } catch {
      show(t("hero.copyFailed"), "error");
    }
  }

  return (
    <section
      style={{
        animation: "var(--animate-scale-in)",
        backgroundImage: "var(--hero-gradient)",
      }}
      className="relative overflow-hidden rounded-3xl p-6 sm:p-10 text-white"
    >
      <div className="relative flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2 mb-3 text-sm opacity-90">
            <span className="text-lg">🇺🇸</span>
            <span className="font-bold">{t("hero.title")}</span>
            <span className="opacity-70">· BK-USD</span>
          </div>

          <div
            className="flex items-baseline gap-3 tnum"
            aria-live="polite"
            aria-atomic="true"
          >
            <div
              key={bkUsd}
              style={{ animation: "var(--animate-fade-up)" }}
              className="font-display font-extrabold text-6xl sm:text-7xl leading-none tracking-tight"
            >
              <span className="num">{formatInt(bkUsd, locale)}</span>
            </div>
            <div className="text-xl opacity-90">{t("hero.unit")}</div>
            <span className="text-sm font-bold opacity-90">{t("price.sell")}</span>
          </div>

          {bkUsdBuy != null ? (
            <div className="mt-2 flex items-baseline gap-2 tnum opacity-90">
              <span className="text-sm font-bold">{t("price.buy")}</span>
              <span className="font-display font-extrabold text-2xl sm:text-3xl leading-none">
                <span className="num">{formatInt(bkUsdBuy, locale)}</span>
              </span>
              <span className="text-sm">{t("hero.unit")}</span>
            </div>
          ) : null}

          <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
            {dir !== "same" && prevBkUsd != null ? (
              <span
                className={
                  "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-bold " +
                  (dir === "up" ? "bg-up/35" : "bg-down/35")
                }
              >
                {dir === "up" ? <ArrowUp size={14} /> : <ArrowDown size={14} />}
                <span className="tnum num">{formatInt(Math.abs(delta), locale)}</span>
                <span className="opacity-80 text-xs">{t("hero.unit")}</span>
                <span className="opacity-60">·</span>
                <span className="tnum text-xs">{pctStr}</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/15 font-bold">
                {t("hero.stable")}
              </span>
            )}
            <span className="opacity-75">{t("hero.lastUpdate")} {relative}</span>
          </div>
        </div>

        <button
          type="button"
          onClick={copy}
          aria-label={t("hero.copy")}
          className="shrink-0 w-11 h-11 grid place-items-center rounded-full bg-white/15 hover:bg-white/25 active:scale-95 transition"
        >
          <Copy size={18} />
        </button>
      </div>
    </section>
  );
}
