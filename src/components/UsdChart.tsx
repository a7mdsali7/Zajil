"use client";

import { useEffect, useMemo, useState } from "react";
import { useLocale } from "@/lib/i18n/context";
import { useSnapshot } from "./SnapshotProvider";
import { formatInt } from "@/lib/utils";

type Point = { d: string; buy?: number; sell: number; src?: string };

const RANGES = [
  { days: 7, key: "chart.d7" },
  { days: 30, key: "chart.d30" },
  { days: 90, key: "chart.d90" },
  { days: 365, key: "chart.year" },
] as const;

function khartoumToday(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Khartoum",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export function UsdChart() {
  const { t, locale } = useLocale();
  const { snapshot } = useSnapshot();
  const [points, setPoints] = useState<Point[] | null>(null);
  const [range, setRange] = useState<number>(30);

  useEffect(() => {
    let alive = true;
    fetch("/api/history")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (alive) setPoints(Array.isArray(data?.points) ? data.points : []);
      })
      .catch(() => {
        if (alive) setPoints([]);
      });
    return () => {
      alive = false;
    };
  }, []);

  const liveSell = snapshot.bkUsdSell ?? snapshot.bkUsd;

  const series = useMemo(() => {
    if (!points) return [];
    const today = khartoumToday();
    const merged = points.filter((p) => p.d !== today);
    if (liveSell > 0) merged.push({ d: today, buy: snapshot.bkUsdBuy, sell: liveSell });
    merged.sort((a, b) => a.d.localeCompare(b.d));
    const cutoff = new Date(`${today}T00:00:00Z`).getTime() - (range - 1) * 86400000;
    return merged.filter((p) => new Date(`${p.d}T00:00:00Z`).getTime() >= cutoff);
  }, [points, range, liveSell, snapshot.bkUsdBuy]);

  const stats = useMemo(() => {
    if (series.length === 0) return null;
    const sells = series.map((p) => p.sell);
    const high = Math.max(...sells);
    const low = Math.min(...sells);
    const first = series[0].sell;
    const last = series[series.length - 1].sell;
    const change = last - first;
    const pct = first > 0 ? (change / first) * 100 : 0;
    return { high, low, change, pct };
  }, [series]);

  const W = 360;
  const H = 160;
  const path = useMemo(() => {
    if (series.length < 2) return { line: "", area: "", ex: 0, ey: 0 };
    const sells = series.map((p) => p.sell);
    const min = Math.min(...sells);
    const max = Math.max(...sells);
    const pad = (max - min) * 0.18 || max * 0.02 || 100;
    const t0 = new Date(`${series[0].d}T00:00:00Z`).getTime();
    const t1 = new Date(`${series[series.length - 1].d}T00:00:00Z`).getTime();
    const span = Math.max(t1 - t0, 86400000);
    const X = (d: string) =>
      8 + ((new Date(`${d}T00:00:00Z`).getTime() - t0) / span) * (W - 16);
    const Y = (v: number) => H - 12 - ((v - (min - pad)) / (max + pad - (min - pad))) * (H - 28);
    const line = series
      .map((p, i) => `${i ? "L" : "M"}${X(p.d).toFixed(1)} ${Y(p.sell).toFixed(1)}`)
      .join(" ");
    const last = series[series.length - 1];
    return {
      line,
      area: `${line} L${X(last.d).toFixed(1)} ${H} L${X(series[0].d).toFixed(1)} ${H} Z`,
      ex: X(last.d),
      ey: Y(last.sell),
    };
  }, [series]);

  const fmtDate = (d: string) =>
    new Date(`${d}T12:00:00Z`).toLocaleDateString(locale === "ar" ? "ar-EG-u-nu-arab" : "en-US", {
      day: "numeric",
      month: "long",
      ...(range > 90 ? { year: "numeric" } : {}),
    });

  const fmtPct = (pct: number) => {
    const abs = Math.abs(pct).toLocaleString(locale === "ar" ? "ar-EG-u-nu-arab" : "en-US", {
      maximumFractionDigits: 1,
      minimumFractionDigits: 1,
    });
    return `${pct > 0 ? "+" : pct < 0 ? "−" : ""}${abs}٪`.replace("٪", locale === "ar" ? "٪" : "%");
  };

  const up = (stats?.change ?? 0) > 0;
  const down = (stats?.change ?? 0) < 0;

  return (
    <section
      dir={locale === "ar" ? "rtl" : "ltr"}
      className="rounded-3xl p-5 sm:p-6 text-white shadow-xl"
      style={{ background: "linear-gradient(160deg,#671368,#43104a)" }}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-sm opacity-85">{t("chart.subtitle")}</div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="tnum num font-display text-4xl sm:text-5xl font-extrabold">
              {formatInt(liveSell, locale)}
            </span>
            <span className="text-sm font-bold opacity-90">
              {t("hero.unit")} · {t("price.sell")}
            </span>
          </div>
        </div>
        {stats ? (
          <div className="rounded-2xl bg-white/15 px-3 py-2 text-center shrink-0">
            <div
              className="tnum num font-extrabold"
              style={{ color: up ? "#fda4af" : down ? "#7ee2a0" : "#fff" }}
            >
              {up ? "▲ " : down ? "▼ " : ""}
              {fmtPct(stats.pct)}
            </div>
            <div className="text-[11px] opacity-85">
              {t(RANGES.find((r) => r.days === range)?.key ?? "chart.d30")}
            </div>
          </div>
        ) : null}
      </div>

      <div className="mt-4 flex gap-1.5" role="tablist" aria-label={t("chart.title")}>
        {RANGES.map((r) => (
          <button
            key={r.days}
            type="button"
            role="tab"
            aria-selected={range === r.days}
            onClick={() => setRange(r.days)}
            className="flex-1 rounded-full py-1.5 text-sm font-extrabold transition active:scale-95"
            style={
              range === r.days
                ? { background: "#c9a24a", color: "#2b0a2c" }
                : { border: "1px solid rgba(255,255,255,.35)", color: "#fff" }
            }
          >
            {t(r.key)}
          </button>
        ))}
      </div>

      {points === null ? (
        <div className="grid h-44 place-items-center text-sm opacity-85">{t("chart.loading")}</div>
      ) : series.length < 2 ? (
        <div className="grid h-44 place-items-center text-sm opacity-85">{t("chart.empty")}</div>
      ) : (
        <div key={range} style={{ animation: "var(--animate-fade-in)" }}>
          <svg viewBox={`0 0 ${W} ${H}`} className="mt-2 block w-full" role="img" aria-label={t("chart.title")}>
            <defs>
              <linearGradient id="usdChartFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#c9a24a" stopOpacity="0.45" />
                <stop offset="1" stopColor="#c9a24a" stopOpacity="0" />
              </linearGradient>
            </defs>
            <g stroke="rgba(255,255,255,.15)">
              <line x1="0" y1={H * 0.25} x2={W} y2={H * 0.25} />
              <line x1="0" y1={H * 0.55} x2={W} y2={H * 0.55} />
              <line x1="0" y1={H * 0.85} x2={W} y2={H * 0.85} />
            </g>
            <path d={path.area} fill="url(#usdChartFill)" />
            <path
              d={path.line}
              fill="none"
              stroke="#e8c877"
              strokeWidth="3"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            <circle cx={path.ex} cy={path.ey} r="5" fill="#fff" stroke="#c9a24a" strokeWidth="3" />
          </svg>
          <div className="flex justify-between text-[11px] opacity-80">
            <span>{fmtDate(series[0].d)}</span>
            <span>{fmtDate(series[series.length - 1].d)}</span>
          </div>
        </div>
      )}

      {stats ? (
        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-2xl bg-white/12 px-2 py-2.5">
            <div className="text-[11px] opacity-85">{t("chart.high")}</div>
            <div className="tnum num font-extrabold">{formatInt(stats.high, locale)}</div>
          </div>
          <div className="rounded-2xl bg-white/12 px-2 py-2.5">
            <div className="text-[11px] opacity-85">{t("chart.low")}</div>
            <div className="tnum num font-extrabold">{formatInt(stats.low, locale)}</div>
          </div>
          <div className="rounded-2xl bg-white/12 px-2 py-2.5">
            <div className="text-[11px] opacity-85">{t("chart.change")}</div>
            <div
              className="tnum num font-extrabold"
              style={{ color: up ? "#fda4af" : down ? "#7ee2a0" : "#fff" }}
            >
              {stats.change > 0 ? "+" : stats.change < 0 ? "−" : ""}
              {formatInt(Math.abs(stats.change), locale)}
            </div>
          </div>
        </div>
      ) : null}

      <p className="mt-3 text-center text-[11px] opacity-75">{t("chart.source")}</p>
    </section>
  );
}
