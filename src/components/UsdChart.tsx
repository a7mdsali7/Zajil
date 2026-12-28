"use client";

import { useEffect, useMemo, useState } from "react";
import { useLocale } from "@/lib/i18n/context";
import { useSnapshot } from "./SnapshotProvider";
import { formatInt, formatPrice } from "@/lib/utils";

type Point = { d: string; buy?: number; sell: number; src?: string };
type YearPoint = { year: number; value: number; unit: "pound" | "dinar" };

// «سنوات» range sentinel (not a day count).
const YEARS = -1;

const RANGES = [
  { days: 7, key: "chart.d7" },
  { days: 30, key: "chart.d30" },
  { days: 90, key: "chart.d90" },
  { days: 365, key: "chart.year" },
  { days: YEARS, key: "chart.years" },
] as const;

// Yearly USD price from AHMED's «رحلة زمنية» post (19 Aug 2026), values as
// published in each era's unit: pounds, then dinars 1992–2006, then pounds.
const YEARLY_POST: YearPoint[] = [
  [1975, 0.28], [1976, 0.28], [1977, 0.28], [1978, 0.28], [1979, 0.29],
  [1980, 0.3], [1981, 0.29], [1982, 0.3], [1983, 0.5], [1984, 1.3],
  [1985, 2], [1986, 4], [1987, 6], [1988, 7], [1989, 12], [1990, 20],
  [1991, 75],
].map(([year, value]): YearPoint => ({ year, value, unit: "pound" })).concat(
  [
    [1992, 1.5], [1993, 2], [1994, 4.5], [1995, 5], [1996, 12], [1997, 15],
    [1998, 19], [1999, 25], [2000, 25.7], [2001, 25.8], [2002, 26.3],
    [2003, 26.8], [2004, 25.5], [2005, 25], [2006, 21],
  ].map(([year, value]): YearPoint => ({ year, value, unit: "dinar" })),
  [
    [2007, 2.1], [2008, 2.15], [2009, 2.39], [2010, 2.9], [2011, 3.7],
    [2012, 5.5], [2013, 7.2], [2014, 8.9], [2015, 10], [2016, 12],
    [2017, 21], [2018, 50], [2019, 70], [2020, 300], [2021, 400],
    [2022, 800], [2023, 1500], [2024, 2450],
  ].map(([year, value]): YearPoint => ({ year, value, unit: "pound" })),
);

const MILESTONES = [
  { year: 1992, key: "chart.m1992" },
  { year: 2007, key: "chart.m2007" },
  { year: 2012, key: "chart.m2012" },
  { year: 2020, key: "chart.m2020" },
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
  const [picked, setPicked] = useState<number | null>(null);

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
  const isYears = range === YEARS;
  const currentYear = Number(khartoumToday().slice(0, 4));

  const series = useMemo(() => {
    if (!points || isYears) return [];
    const today = khartoumToday();
    const merged = points.filter((p) => p.d !== today);
    if (liveSell > 0) merged.push({ d: today, buy: snapshot.bkUsdBuy, sell: liveSell });
    merged.sort((a, b) => a.d.localeCompare(b.d));
    const cutoff = new Date(`${today}T00:00:00Z`).getTime() - (range - 1) * 86400000;
    return merged.filter((p) => new Date(`${p.d}T00:00:00Z`).getTime() >= cutoff);
  }, [points, range, isYears, liveSell, snapshot.bkUsdBuy]);

  // 1975→today: post figures through 2024, then each recorded year from
  // history (2025 year-end = 3,750), current year = live sell price.
  const yearSeries = useMemo<YearPoint[]>(() => {
    const byYear = new Map<number, YearPoint>();
    for (const p of YEARLY_POST) byYear.set(p.year, p);
    for (const p of points ?? []) {
      const y = Number(p.d.slice(0, 4));
      if (y >= 2025 && p.sell > 0) byYear.set(y, { year: y, value: p.sell, unit: "pound" });
    }
    if (!byYear.has(2025)) byYear.set(2025, { year: 2025, value: 3750, unit: "pound" });
    if (liveSell > 0) byYear.set(currentYear, { year: currentYear, value: liveSell, unit: "pound" });
    return [...byYear.values()].sort((a, b) => a.year - b.year);
  }, [points, liveSell, currentYear]);

  const stats = useMemo(() => {
    if (isYears) {
      if (yearSeries.length === 0) return null;
      const values = yearSeries.map((p) => p.value);
      const first = yearSeries[0].value;
      const last = yearSeries[yearSeries.length - 1].value;
      return {
        high: Math.max(...values),
        low: Math.min(...values),
        change: last - first,
        pct: first > 0 ? ((last - first) / first) * 100 : 0,
        multiple: first > 0 ? last / first : 0,
      };
    }
    if (series.length === 0) return null;
    const sells = series.map((p) => p.sell);
    const high = Math.max(...sells);
    const low = Math.min(...sells);
    const first = series[0].sell;
    const last = series[series.length - 1].sell;
    const change = last - first;
    const pct = first > 0 ? (change / first) * 100 : 0;
    return { high, low, change, pct, multiple: first > 0 ? last / first : 0 };
  }, [isYears, series, yearSeries]);

  const W = 360;
  const H = 160;

  const path = useMemo(() => {
    if (isYears) {
      if (yearSeries.length < 2) return { line: "", area: "", ex: 0, ey: 0 };
      const y0 = yearSeries[0].year;
      const y1 = yearSeries[yearSeries.length - 1].year;
      const logs = yearSeries.map((p) => Math.log10(Math.max(p.value, 0.01)));
      const lo = Math.min(...logs);
      const hi = Math.max(...logs);
      const pad = (hi - lo) * 0.08 || 0.2;
      const X = (year: number) => 8 + ((year - y0) / Math.max(y1 - y0, 1)) * (W - 16);
      const Y = (v: number) =>
        H - 12 - ((Math.log10(Math.max(v, 0.01)) - (lo - pad)) / (hi + pad - (lo - pad))) * (H - 34);
      const line = yearSeries
        .map((p, i) => `${i ? "L" : "M"}${X(p.year).toFixed(1)} ${Y(p.value).toFixed(1)}`)
        .join(" ");
      const last = yearSeries[yearSeries.length - 1];
      return {
        line,
        area: `${line} L${X(last.year).toFixed(1)} ${H} L${X(y0).toFixed(1)} ${H} Z`,
        ex: X(last.year),
        ey: Y(last.value),
        X,
        Y,
      };
    }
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
  }, [isYears, series, yearSeries]);

  const fmtDate = (d: string) =>
    new Date(`${d}T12:00:00Z`).toLocaleDateString(locale === "ar" ? "ar-EG-u-nu-arab" : "en-US", {
      day: "numeric",
      month: "long",
      ...(range > 90 ? { year: "numeric" } : {}),
    });

  const fmtYear = (y: number) =>
    y.toLocaleString(locale === "ar" ? "ar-EG-u-nu-arab" : "en-US", { useGrouping: false });

  const fmtValue = (v: number) => (v < 100 ? formatPrice(v, locale) : formatInt(v, locale));

  const fmtPct = (pct: number) => {
    const abs = Math.abs(pct).toLocaleString(locale === "ar" ? "ar-EG-u-nu-arab" : "en-US", {
      maximumFractionDigits: 1,
      minimumFractionDigits: 1,
    });
    return `${pct > 0 ? "+" : pct < 0 ? "−" : ""}${abs}٪`.replace("٪", locale === "ar" ? "٪" : "%");
  };

  const up = (stats?.change ?? 0) > 0;
  const down = (stats?.change ?? 0) < 0;
  const hasChart = isYears ? yearSeries.length >= 2 : series.length >= 2;
  const pickedPoint = isYears && picked !== null ? yearSeries[picked] : null;

  const pickFromEvent = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!isYears || yearSeries.length === 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = (e.clientX - rect.left) / rect.width;
    // SVG x grows left→right in both locales; year axis is chronological.
    const year = yearSeries[0].year + ratio * (yearSeries[yearSeries.length - 1].year - yearSeries[0].year);
    let best = 0;
    yearSeries.forEach((p, i) => {
      if (Math.abs(p.year - year) < Math.abs(yearSeries[best].year - year)) best = i;
    });
    setPicked(best);
  };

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
              {isYears ? (
                <>×{formatInt(stats.multiple, locale)}</>
              ) : (
                <>
                  {up ? "▲ " : down ? "▼ " : ""}
                  {fmtPct(stats.pct)}
                </>
              )}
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
            onClick={() => {
              setRange(r.days);
              setPicked(null);
            }}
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

      {points === null && !isYears ? (
        <div className="grid h-44 place-items-center text-sm opacity-85">{t("chart.loading")}</div>
      ) : !hasChart ? (
        <div className="grid h-44 place-items-center text-sm opacity-85">{t("chart.empty")}</div>
      ) : (
        <div key={range} style={{ animation: "var(--animate-fade-in)" }}>
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="mt-2 block w-full touch-none"
            role="img"
            aria-label={t("chart.title")}
            onPointerMove={pickFromEvent}
            onPointerDown={pickFromEvent}
          >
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
            {isYears && "X" in path && path.X
              ? MILESTONES.map((m, i) => (
                  <g key={m.year}>
                    <line
                      x1={path.X!(m.year)}
                      y1={10}
                      x2={path.X!(m.year)}
                      y2={H - 6}
                      stroke="rgba(255,255,255,.4)"
                      strokeDasharray="3 4"
                    />
                    <text
                      x={path.X!(m.year)}
                      y={i % 2 ? 26 : 14}
                      textAnchor={m.year >= 2020 ? "end" : "middle"}
                      fontSize="8.5"
                      fill="rgba(255,255,255,.85)"
                    >
                      {fmtYear(m.year)}
                    </text>
                  </g>
                ))
              : null}
            <path d={path.area} fill="url(#usdChartFill)" />
            <path
              d={path.line}
              fill="none"
              stroke="#e8c877"
              strokeWidth="3"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            {isYears && pickedPoint && "X" in path && path.X && path.Y ? (
              <circle
                cx={path.X(pickedPoint.year)}
                cy={path.Y(pickedPoint.value)}
                r="6"
                fill="#c9a24a"
                stroke="#fff"
                strokeWidth="2.5"
              />
            ) : null}
            <circle cx={path.ex} cy={path.ey} r="5" fill="#fff" stroke="#c9a24a" strokeWidth="3" />
          </svg>
          <div className="flex justify-between text-[11px] opacity-80" dir="ltr">
            {isYears ? (
              <>
                <span>{fmtYear(yearSeries[0].year)}</span>
                <span>
                  {t("chart.today")} · {fmtYear(yearSeries[yearSeries.length - 1].year)}
                </span>
              </>
            ) : (
              <>
                <span>{fmtDate(series[0].d)}</span>
                <span>{fmtDate(series[series.length - 1].d)}</span>
              </>
            )}
          </div>
          {isYears ? (
            <div className="mt-2 min-h-6 text-center text-sm font-bold">
              {pickedPoint ? (
                <span className="tnum num">
                  {fmtYear(pickedPoint.year)}: {fmtValue(pickedPoint.value)}{" "}
                  {t(pickedPoint.unit === "dinar" ? "chart.dinar" : "chart.pound")}
                  {MILESTONES.some((m) => m.year === pickedPoint.year)
                    ? ` · ${t(MILESTONES.find((m) => m.year === pickedPoint.year)!.key)}`
                    : ""}
                </span>
              ) : (
                <span className="text-[11px] font-normal opacity-75">{t("chart.tapPoint")}</span>
              )}
            </div>
          ) : null}
        </div>
      )}

      {stats ? (
        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-2xl bg-white/12 px-2 py-2.5">
            <div className="text-[11px] opacity-85">{t("chart.high")}</div>
            <div className="tnum num font-extrabold">{fmtValue(stats.high)}</div>
          </div>
          <div className="rounded-2xl bg-white/12 px-2 py-2.5">
            <div className="text-[11px] opacity-85">{t("chart.low")}</div>
            <div className="tnum num font-extrabold">{fmtValue(stats.low)}</div>
          </div>
          <div className="rounded-2xl bg-white/12 px-2 py-2.5">
            <div className="text-[11px] opacity-85">{t("chart.change")}</div>
            <div
              className="tnum num font-extrabold"
              style={{ color: up ? "#fda4af" : down ? "#7ee2a0" : "#fff" }}
            >
              {isYears ? (
                <>×{formatInt(stats.multiple, locale)}</>
              ) : (
                <>
                  {stats.change > 0 ? "+" : stats.change < 0 ? "−" : ""}
                  {formatInt(Math.abs(stats.change), locale)}
                </>
              )}
            </div>
          </div>
        </div>
      ) : null}

      {isYears ? (
        <>
          <p className="mt-3 text-center text-[11px] opacity-75">{t("chart.logScale")}</p>
          <p className="mt-1 text-center text-[11px] font-bold text-[#e8c877]">
            {t("chart.oldPound", { n: formatInt(liveSell * 1000, locale) })}
          </p>
          <p className="mt-1 text-center text-[11px] opacity-75">{t("chart.yearsSource")}</p>
        </>
      ) : (
        <p className="mt-3 text-center text-[11px] opacity-75">{t("chart.source")}</p>
      )}
    </section>
  );
}
