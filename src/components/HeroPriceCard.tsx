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
  flag = "🇺🇸",
  title,
  code = "BK-USD",
}: {
  bkUsd: number;
  bkUsdBuy?: number;
  prevBkUsd: number | null;
  updatedAt: number;
  flag?: string;
  title?: string;
  code?: string;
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
      <svg
        viewBox="0 0 1932 1932"
        aria-hidden="true"
        className="pointer-events-none absolute -left-10 top-1/2 h-[130%] -translate-y-1/2 opacity-10"
      >
        <path fill="#ffffff" d="M510,465 C500,600 540,720 640,800 C760,890 900,880 1000,900 C1100,925 1170,990 1180,1080 C1185,1150 1140,1200 1065,1230 C1110,1160 1125,1090 1110,1010 C1090,920 1020,870 920,850 C780,825 640,790 580,640 C540,540 515,500 510,465 Z" />
        <path fill="#ffffff" d="M1078,760 C1120,700 1180,665 1245,665 C1300,668 1345,700 1352,720 C1400,715 1440,735 1462,752 C1400,745 1340,760 1300,820 C1260,880 1250,960 1250,1040 C1248,1060 1240,1075 1230,1085 C1230,1000 1220,920 1190,860 C1160,800 1120,775 1078,760 Z" />
        <path fill="#ffffff" d="M570,822 C620,930 720,1010 840,1043 C880,1052 920,1045 930,1030 C960,1000 1000,965 1035,968 C1050,970 1065,976 1072,982 C1000,930 900,918 800,918 C700,918 630,880 570,822 Z" />
        <path fill="#ffffff" d="M1100,1065 C1090,1140 1050,1200 1000,1240 C920,1300 850,1300 780,1330 C700,1370 660,1440 645,1510 C665,1420 700,1340 760,1260 C840,1160 930,1110 1030,1100 C1070,1095 1090,1085 1100,1065 Z" />
      </svg>
      <div className="relative flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2 mb-3 text-sm opacity-90">
            <span className="text-lg">{flag}</span>
            <span className="font-bold">{title ?? t("hero.title")}</span>
            <span className="opacity-70">· {code}</span>
          </div>

          <div aria-live="polite" aria-atomic="true">
            <div className="text-xs font-bold opacity-80">{t("price.sell")}</div>
            <div
              key={bkUsd}
              style={{ animation: "var(--animate-fade-up)" }}
              className="mt-1 flex items-baseline gap-2 tnum"
            >
              <span className="num font-display font-extrabold text-5xl sm:text-6xl leading-none tracking-tight">
                {formatInt(bkUsd, locale)}
              </span>
              <span className="text-lg opacity-90">{t("hero.unit")}</span>
            </div>
          </div>

          {bkUsdBuy != null ? (
            <div className="mt-4 pt-3 border-t border-white/20 flex items-baseline gap-2 tnum">
              <span className="text-xs font-bold opacity-80">{t("price.buy")}</span>
              <span className="num font-display font-extrabold text-xl sm:text-2xl leading-none">
                {formatInt(bkUsdBuy, locale)}
              </span>
              <span className="text-sm opacity-90">{t("hero.unit")}</span>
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
