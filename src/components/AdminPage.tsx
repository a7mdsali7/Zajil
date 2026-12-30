"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  BarChart3,
  BellRing,
  Globe2,
  RefreshCw,
  Users,
  Eye,
  EyeOff,
  Lock,
  Plus,
  Save,
  Trash2,
  X,
} from "lucide-react";
import { Header } from "./Header";
import { SiteFooter } from "./SiteFooter";
import type { Currency, PriceSnapshot } from "@/lib/types";
import { useToast } from "./Toast";
import { storage, AuthError } from "@/lib/storage";
import { useLocale } from "@/lib/i18n/context";
import { currencyPool } from "@/lib/currencies";
import { useSnapshot } from "./SnapshotProvider";

const USD = "USD";

export function AdminPage() {
  const { show } = useToast();
  const { t, locale } = useLocale();
  const router = useRouter();
  const { ready, snapshot, handleSaved } = useSnapshot();

  const [unlocked, setUnlocked] = useState(false);
  const [password, setPassword] = useState("");
  const [bkBuy, setBkBuy] = useState("");
  const [bkSell, setBkSell] = useState("");
  const [currencies, setCurrencies] = useState<Currency[]>([]);
  const [order, setOrder] = useState<string[]>([]);
  const [disabled, setDisabled] = useState<Set<string>>(new Set());
  const [saving, setSaving] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [autoEnabled, setAutoEnabled] = useState<boolean | null>(null);
  const [autoStatus, setAutoStatus] = useState<{
    lastCheckAt: number | null;
    lastOutcome: string | null;
    lastBuy: number | null;
    lastSell: number | null;
  } | null>(null);
  const [crossEnabled, setCrossEnabled] = useState<boolean | null>(null);
  const [crossLast, setCrossLast] = useState<number | null>(null);
  const [crossAttempt, setCrossAttempt] = useState<number | null>(null);
  const [crossOutcome, setCrossOutcome] = useState<string | null>(null);
  const [crossSource, setCrossSource] = useState<string | null>(null);
  const [historyInfo, setHistoryInfo] = useState<{
    count: number;
    lastDay: string;
    lastSell: number;
    lastSrc: string;
  } | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [unlocking, setUnlocking] = useState(false);
  const [stats, setStats] = useState<{
    days: Array<{
      day: string;
      visits: number;
      uniques: number;
      countries: Record<string, number>;
      paths: Record<string, number>;
    }>;
    pushSubscribers: number;
    generatedAt?: number;
    today?: string;
    countingSince?: string;
  } | null>(null);
  const [statsLoading, setStatsLoading] = useState(false);

  // All admin timestamps are shown in Khartoum time with Latin digits so
  // they can be compared directly with the price inputs.
  const fmtTime = (ts: number) =>
    new Intl.DateTimeFormat(locale === "ar" ? "ar-SD-u-nu-latn" : "en-GB", {
      timeZone: "Africa/Khartoum",
      day: "numeric",
      month: "short",
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date(ts));

  async function loadStats() {
    setStatsLoading(true);
    try {
      const res = await fetch("/api/stats", {
        headers: { "x-zajil-password": password },
        signal: AbortSignal.timeout(10000),
      });
      if (res.status === 401) {
        setUnlocked(false);
        setPassword("");
        show(t("admin.wrongPassword"), "error");
        return;
      }
      if (!res.ok) throw new Error("stats");
      setStats(await res.json());
    } catch {
      show(t("admin.networkError"), "error");
    } finally {
      setStatsLoading(false);
    }
  }

  useEffect(() => {
    fetch("/api/auto")
      .then((r) => r.json())
      .then((d) => {
        setAutoEnabled(!!d.enabled);
        setAutoStatus({
          lastCheckAt: typeof d.lastCheckAt === "number" ? d.lastCheckAt : null,
          lastOutcome: typeof d.lastOutcome === "string" ? d.lastOutcome : null,
          lastBuy: typeof d.lastBuy === "number" ? d.lastBuy : null,
          lastSell: typeof d.lastSell === "number" ? d.lastSell : null,
        });
      })
      .catch(() => setAutoEnabled(null));
    fetch("/api/cross")
      .then((r) => r.json())
      .then((d) => {
        setCrossEnabled(!!d.enabled);
        setCrossLast(typeof d.lastUpdatedAt === "number" ? d.lastUpdatedAt : null);
        setCrossAttempt(typeof d.lastAttemptAt === "number" ? d.lastAttemptAt : null);
        setCrossOutcome(typeof d.lastOutcome === "string" ? d.lastOutcome : null);
        setCrossSource(typeof d.source === "string" ? d.source : null);
      })
      .catch(() => setCrossEnabled(null));
    fetch("/api/history")
      .then((r) => r.json())
      .then((d) => {
        const points = Array.isArray(d.points) ? d.points : [];
        const last = points[points.length - 1];
        if (last) {
          setHistoryInfo({
            count: points.length,
            lastDay: String(last.d),
            lastSell: Number(last.sell),
            lastSrc: String(last.src ?? ""),
          });
        }
      })
      .catch(() => setHistoryInfo(null));
  }, []);

  async function toggleCross() {
    if (crossEnabled == null) return;
    const next = !crossEnabled;
    try {
      const res = await fetch("/api/cross", {
        method: "POST",
        headers: { "content-type": "application/json", "x-zajil-password": password },
        body: JSON.stringify({ enabled: next }),
      });
      if (!res.ok) throw new Error("failed");
      const d = await res.json();
      setCrossEnabled(next);
      if (typeof d.lastUpdatedAt === "number") setCrossLast(d.lastUpdatedAt);
      if (typeof d.lastAttemptAt === "number") setCrossAttempt(d.lastAttemptAt);
      if (typeof d.lastOutcome === "string") setCrossOutcome(d.lastOutcome);
      if (typeof d.source === "string") setCrossSource(d.source);
      show(next ? t("admin.crossOn") : t("admin.crossOff"), "success");
    } catch {
      show(t("admin.networkError"), "error");
    }
  }

  async function toggleAuto() {
    if (autoEnabled == null) return;
    const next = !autoEnabled;
    try {
      const res = await fetch("/api/auto", {
        method: "POST",
        headers: { "content-type": "application/json", "x-zajil-password": password },
        body: JSON.stringify({ enabled: next }),
      });
      if (!res.ok) throw new Error("failed");
      const d = await res.json().catch(() => null);
      setAutoEnabled(next);
      if (d) {
        setAutoStatus({
          lastCheckAt: typeof d.lastCheckAt === "number" ? d.lastCheckAt : null,
          lastOutcome: typeof d.lastOutcome === "string" ? d.lastOutcome : null,
          lastBuy: typeof d.lastBuy === "number" ? d.lastBuy : null,
          lastSell: typeof d.lastSell === "number" ? d.lastSell : null,
        });
      }
      show(next ? t("admin.autoOn") : t("admin.autoOff"), "success");
    } catch {
      show(t("admin.networkError"), "error");
    }
  }

  const formInitialized = useRef(false);
  useEffect(() => {
    if (!ready) return;
    if (formInitialized.current) {
      const pool = currencyPool(snapshot);
      const rates = new Map(pool.map((c) => [c.code, c.rateToUsd]));
      setCurrencies((prev) =>
        prev.map((c) => (rates.has(c.code) ? { ...c, rateToUsd: rates.get(c.code)! } : c)),
      );
      return;
    }
    formInitialized.current = true;
    setBkBuy(String(snapshot.bkUsdBuy ?? snapshot.bkUsd));
    setBkSell(String(snapshot.bkUsdSell ?? snapshot.bkUsd));
    const pool = currencyPool(snapshot);
    setCurrencies(pool.map((c) => ({ ...c })));

    const knownCodes = new Set(pool.map((c) => c.code));
    const seen = new Set<string>();
    const initialOrder: string[] = [];
    for (const code of snapshot.order ?? []) {
      if (knownCodes.has(code) && !seen.has(code)) {
        initialOrder.push(code);
        seen.add(code);
      }
    }
    for (const c of pool) if (!seen.has(c.code)) initialOrder.push(c.code);
    setOrder(initialOrder);
    setDisabled(new Set((snapshot.disabled ?? []).filter((c) => c !== USD && knownCodes.has(c))));
  }, [ready, snapshot]);

  function move(code: string, delta: -1 | 1) {
    setOrder((prev) => {
      const i = prev.indexOf(code);
      const j = i + delta;
      if (i < 0 || j < 0 || j >= prev.length) return prev;
      const next = prev.slice();
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  }

  function toggleDisabled(code: string) {
    if (code === USD) return;
    setDisabled((prev) => {
      const next = new Set(prev);
      if (next.has(code)) next.delete(code);
      else next.add(code);
      return next;
    });
  }

  function addCurrency(c: Currency) {
    setCurrencies((prev) => [...prev, c]);
    setOrder((prev) => [...prev, c.code]);
  }

  function removeCurrency(code: string) {
    if (code === USD) return;
    if (!confirm(t("admin.removeConfirm", { code }))) return;
    setCurrencies((prev) => prev.filter((c) => c.code !== code));
    setOrder((prev) => prev.filter((c) => c !== code));
    setDisabled((prev) => {
      if (!prev.has(code)) return prev;
      const next = new Set(prev);
      next.delete(code);
      return next;
    });
  }

  // Re-read the public snapshot and check the intended price is really
  // what the site now displays. true = verified, false = old price still
  // shown, null = network could not answer.
  async function verifySaved(buy: number, sell: number): Promise<boolean | null> {
    try {
      const res = await fetch("/api/snapshot", {
        cache: "no-store",
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) return null;
      const data = await res.json();
      const cur = data?.current;
      if (!cur) return null;
      return cur.bkUsdBuy === buy && (cur.bkUsdSell ?? cur.bkUsd) === sell;
    } catch {
      return null;
    }
  }

  async function save() {
    const buy = Number(bkBuy);
    const sell = Number(bkSell);
    if (!Number.isFinite(buy) || !Number.isFinite(sell) || buy <= 0 || sell <= 0) {
      setFormError(t("admin.invalidPrice"));
      return;
    }
    if (sell <= buy) {
      setFormError(t("admin.sellBelowBuy"));
      return;
    }
    setFormError(null);
    const curSell = snapshot.bkUsdSell ?? snapshot.bkUsd;
    const jumpPct = curSell > 0 ? ((sell - curSell) / curSell) * 100 : 0;
    if (Math.abs(jumpPct) >= 5 || sell - buy > 2000) {
      const ok = confirm(
        t("admin.jumpConfirm", {
          old: curSell.toLocaleString("en-US"),
          new: sell.toLocaleString("en-US"),
          pct: `${jumpPct >= 0 ? "+" : ""}${jumpPct.toFixed(1)}`,
        }),
      );
      if (!ok) return;
    }
    setSaving(true);
    const next: PriceSnapshot = {
      bkUsd: sell,
      bkUsdBuy: buy,
      bkUsdSell: sell,
      updatedAt: Date.now(),
      currencies,
      order,
      disabled: Array.from(disabled),
    };
    try {
      const saved = await storage.save(next, password);
      handleSaved(saved);
      const verified = await verifySaved(buy, sell);
      if (verified === true) {
        show(
          t("admin.savedVerified", {
            buy: buy.toLocaleString("en-US"),
            sell: sell.toLocaleString("en-US"),
          }),
          "success",
        );
        router.push("/");
      } else {
        // Save was accepted but the re-read could not confirm it (weak
        // network or cache). Stay here and say so plainly instead of a
        // raw "Failed to fetch" or a false success.
        show(t("admin.savedUnverified"), "info");
      }
    } catch (e) {
      if (e instanceof AuthError) {
        setUnlocked(false);
        setPassword("");
        show(t("admin.wrongPassword"), "error");
      } else if ((e as { status?: number })?.status === 400) {
        setFormError(t("admin.invalidPrice"));
      } else {
        // The POST may still have landed before the network dropped;
        // settle it by re-reading instead of guessing either way.
        const verified = await verifySaved(buy, sell);
        if (verified === true) {
          handleSaved(next);
          show(
            t("admin.savedVerified", {
              buy: buy.toLocaleString("en-US"),
              sell: sell.toLocaleString("en-US"),
            }),
            "success",
          );
          router.push("/");
        } else {
          show(t("admin.saveFailedNetwork"), "error");
        }
      }
    } finally {
      setSaving(false);
    }
  }

  const byCode = new Map(currencies.map((c) => [c.code, c]));
  const existingCodes = new Set(currencies.map((c) => c.code));

  return (
    <>
      <Header backHref="/" />
      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
        <header
          style={{ animation: "var(--animate-fade-up)" }}
          className="mb-6 sm:mb-8 flex items-start justify-between gap-4"
        >
          <div>
            <div className="font-mono text-[10px] tracking-[0.3em] uppercase text-text2 mb-1.5 flex items-center gap-2">
              <Lock size={10} className="text-accent" />
              {t("admin.locked")}
            </div>
            <h1 className="font-display font-extrabold text-3xl sm:text-5xl tracking-tight leading-[0.95]">
              {t("admin.title")}
            </h1>
            <p className="mt-2 text-text2 text-sm sm:text-base max-w-md">{t("admin.subtitle")}</p>
          </div>
        </header>

        {!unlocked ? (
          <form
            style={{ animation: "var(--animate-scale-in)" }}
            onSubmit={async (e) => {
              e.preventDefault();
              setUnlocking(true);
              try {
                const res = await fetch("/api/stats", {
                  headers: { "x-zajil-password": password },
                  signal: AbortSignal.timeout(10000),
                });
                if (res.status === 401) {
                  show(t("admin.wrongPassword"), "error");
                  return;
                }
                if (!res.ok) {
                  show(t("admin.networkError"), "error");
                  return;
                }
                setStats(await res.json());
                setUnlocked(true);
              } catch {
                // A network failure proves nothing about the password;
                // stay locked and say the network is the problem.
                show(t("admin.networkError"), "error");
              } finally {
                setUnlocking(false);
              }
            }}
            className="rounded-3xl border border-border bg-surface p-6 sm:p-8 space-y-4 shadow-xl shadow-black/5 dark:shadow-black/30"
          >
            <label className="block">
              <span className="font-mono text-[10px] tracking-[0.3em] uppercase text-text2">
                {t("admin.password")}
              </span>
              <input
                type="password"
                autoFocus
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-2 w-full rounded-xl px-4 py-3 bg-bg border border-border font-mono tracking-widest outline-none focus:border-accent transition"
                placeholder="••••••••"
              />
            </label>
            <button
              type="submit"
              disabled={unlocking}
              className="w-full rounded-xl bg-accent hover:bg-deep disabled:opacity-60 text-white font-bold py-3 transition inline-flex items-center justify-center gap-2"
            >
              <Lock size={16} />
              {t("admin.enter")}
            </button>
          </form>
        ) : (
          <div style={{ animation: "var(--animate-scale-in)" }} className="space-y-5">
            <div className="rounded-2xl border border-border bg-surface px-4 py-3 text-sm">
              <div className="font-bold num">
                {t("admin.currentPrice", {
                  buy: (snapshot.bkUsdBuy ?? snapshot.bkUsd).toLocaleString("en-US"),
                  sell: (snapshot.bkUsdSell ?? snapshot.bkUsd).toLocaleString("en-US"),
                })}
              </div>
              {snapshot.updatedAt ? (
                <div className="text-xs text-text2 mt-0.5">
                  {t("admin.currentUpdated", { time: fmtTime(snapshot.updatedAt) })}
                </div>
              ) : null}
              {Number(bkBuy) !== (snapshot.bkUsdBuy ?? snapshot.bkUsd) ||
              Number(bkSell) !== (snapshot.bkUsdSell ?? snapshot.bkUsd) ? (
                <div className="text-xs font-bold text-accent mt-1">{t("admin.unsaved")}</div>
              ) : null}
              {formError ? (
                <div className="text-xs font-bold text-red-400 mt-1">{formError}</div>
              ) : null}
            </div>
            <div className="rounded-3xl border border-accent/30 bg-gradient-to-br from-accent/5 to-deep/10 p-5 sm:p-7 grid grid-cols-1 sm:grid-cols-2 gap-5">
              <label className="block">
                <span className="font-mono text-[10px] tracking-[0.3em] uppercase text-text2">
                  {t("admin.bkSell")}
                </span>
                <input
                  type="text"
                  inputMode="decimal"
                  value={bkSell}
                  onChange={(e) => setBkSell(e.target.value.replace(/[^\d.]/g, ""))}
                  dir="ltr"
                  className="mt-2 w-full bg-transparent font-display font-extrabold text-4xl sm:text-6xl tnum tracking-tight outline-none"
                />
              </label>
              <label className="block">
                <span className="font-mono text-[10px] tracking-[0.3em] uppercase text-text2">
                  {t("admin.bkBuy")}
                </span>
                <input
                  type="text"
                  inputMode="decimal"
                  value={bkBuy}
                  onChange={(e) => setBkBuy(e.target.value.replace(/[^\d.]/g, ""))}
                  dir="ltr"
                  className="mt-2 w-full bg-transparent font-display font-extrabold text-3xl sm:text-4xl tnum tracking-tight outline-none"
                />
              </label>
            </div>

            <section className="rounded-2xl border border-border bg-surface overflow-hidden">
              <div className="px-5 py-4 border-b border-border flex items-start justify-between gap-3 flex-wrap">
                <div>
                  <h2 className="font-bold text-sm">{t("admin.currencies")}</h2>
                  <p className="text-xs text-text2 mt-0.5">{t("admin.currenciesHint")}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setDialogOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-accent/40 bg-accent/10 text-accent px-3 py-1.5 text-xs font-bold hover:bg-accent/20 transition active:scale-95"
                  >
                    <Plus size={14} />
                    {t("admin.addCurrency")}
                  </button>
                </div>
              </div>
              <ul className="divide-y divide-border">
                {order.map((code, i) => {
                  const c = byCode.get(code);
                  if (!c) return null;
                  const isDisabled = disabled.has(code);
                  const isUsd = code === USD;
                  const atTop = i === 0;
                  const atBottom = i === order.length - 1;
                  return (
                    <li
                      key={code}
                      className={
                        "flex items-center gap-2 sm:gap-3 px-3 sm:px-4 py-3 transition " +
                        (isDisabled ? "opacity-50" : "")
                      }
                    >
                      <div className="flex flex-col">
                        <button
                          type="button"
                          aria-label={t("admin.moveUp")}
                          title={t("admin.moveUp")}
                          disabled={atTop}
                          onClick={() => move(code, -1)}
                          className="w-7 h-5 grid place-items-center rounded-t-md border border-border bg-bg hover:border-accent hover:text-accent disabled:opacity-30 disabled:cursor-not-allowed transition active:scale-95"
                        >
                          <ArrowUp size={12} />
                        </button>
                        <button
                          type="button"
                          aria-label={t("admin.moveDown")}
                          title={t("admin.moveDown")}
                          disabled={atBottom}
                          onClick={() => move(code, 1)}
                          className="w-7 h-5 grid place-items-center rounded-b-md border border-t-0 border-border bg-bg hover:border-accent hover:text-accent disabled:opacity-30 disabled:cursor-not-allowed transition active:scale-95"
                        >
                          <ArrowDown size={12} />
                        </button>
                      </div>

                      <div className="flex-1 min-w-0 flex items-center gap-2">
                        <span className="text-xl sm:text-2xl shrink-0">{c.flag}</span>
                        <div className="min-w-0">
                          <div className="text-sm font-bold truncate">
                            {locale === "ar" ? c.nameAr : c.name}
                          </div>
                          <div className="font-mono text-[10px] tracking-wider uppercase text-text2">
                            {c.code}
                          </div>
                        </div>
                      </div>

                      <div
                        aria-label={t("admin.rate")}
                        title={t("admin.rate")}
                        dir="ltr"
                        className="w-20 sm:w-28 rounded-lg px-2 sm:px-3 py-2 bg-bg border border-border font-mono text-sm tnum text-center text-text2"
                      >
                        {c.rateToUsd.toFixed(4)}
                      </div>

                      <button
                        type="button"
                        aria-label={
                          isUsd
                            ? t("admin.usdLocked")
                            : isDisabled
                              ? t("admin.disabled")
                              : t("admin.enabled")
                        }
                        title={
                          isUsd
                            ? t("admin.usdLocked")
                            : isDisabled
                              ? t("admin.disabled")
                              : t("admin.enabled")
                        }
                        disabled={isUsd}
                        onClick={() => toggleDisabled(code)}
                        className={
                          "w-9 h-9 grid place-items-center rounded-lg border transition active:scale-95 " +
                          (isUsd
                            ? "border-border bg-bg text-text2 cursor-not-allowed"
                            : isDisabled
                              ? "border-border bg-bg text-text2 hover:border-accent hover:text-accent"
                              : "border-accent/40 bg-accent/10 text-accent hover:bg-accent/20")
                        }
                      >
                        {isDisabled ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>

                      {isUsd ? null : (
                        <button
                          type="button"
                          aria-label={t("admin.remove")}
                          title={t("admin.remove")}
                          onClick={() => removeCurrency(code)}
                          className="w-9 h-9 grid place-items-center rounded-lg border border-border bg-bg text-text2 hover:border-red-400 hover:text-red-400 transition active:scale-95"
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>

            <div className="rounded-2xl border border-border bg-surface p-4 flex items-center justify-between gap-3">
              <div>
                <div className="font-bold text-sm">{t("admin.auto")}</div>
                <div className="text-xs text-text2 mt-0.5">
                  {autoEnabled == null ? "…" : autoEnabled ? t("admin.autoOn") : t("admin.autoOff")}
                </div>
                <div className="text-xs text-text2 mt-0.5">{t("admin.autoWindow")}</div>
                {autoStatus?.lastCheckAt ? (
                  <div className="text-xs text-text2 mt-0.5">
                    {t("admin.autoLastCheck", { time: fmtTime(autoStatus.lastCheckAt) })}
                    {autoStatus.lastOutcome
                      ? " · " +
                        t(
                          autoStatus.lastOutcome === "updated"
                            ? "admin.autoOutcomeUpdated"
                            : autoStatus.lastOutcome === "unchanged"
                              ? "admin.autoOutcomeUnchanged"
                              : autoStatus.lastOutcome === "no_price_found"
                                ? "admin.autoOutcomeNoPrice"
                                : autoStatus.lastOutcome === "fetch_failed"
                                  ? "admin.autoOutcomeFetchFailed"
                                  : autoStatus.lastOutcome === "rejected_sanity"
                                    ? "admin.autoOutcomeRejected"
                                    : "admin.autoOutcomeNoSnapshot",
                          {
                            buy: (autoStatus.lastBuy ?? 0).toLocaleString("en-US"),
                            sell: (autoStatus.lastSell ?? 0).toLocaleString("en-US"),
                          },
                        )
                      : ""}
                  </div>
                ) : (
                  <div className="text-xs text-text2 mt-0.5">{t("admin.autoNoCheck")}</div>
                )}
              </div>
              <button
                type="button"
                onClick={toggleAuto}
                disabled={autoEnabled == null}
                aria-pressed={!!autoEnabled}
                className={`shrink-0 w-14 h-8 rounded-full transition relative ${
                  autoEnabled ? "bg-accent" : "bg-border"
                }`}
              >
                <span
                  className={`absolute top-1 w-6 h-6 rounded-full bg-white transition-all ${
                    autoEnabled ? "start-7" : "start-1"
                  }`}
                />
              </button>
            </div>


            <div className="rounded-2xl border border-border bg-surface p-4 flex items-center justify-between gap-3">
              <div>
                <div className="font-bold text-sm">{t("admin.cross")}</div>
                <div className="text-xs text-text2 mt-0.5">
                  {crossEnabled == null ? "…" : crossEnabled ? t("admin.crossOn") : t("admin.crossOff")}
                </div>
                {crossLast ? (
                  <div className="text-xs text-text2 mt-0.5">
                    {t("admin.crossLast")}: {fmtTime(crossLast)}
                    {crossSource ? " · " + t("admin.crossSource", { source: crossSource }) : ""}
                  </div>
                ) : null}
                {crossOutcome === "failed" && crossAttempt && (!crossLast || crossAttempt > crossLast) ? (
                  <div className="text-xs font-bold text-red-400 mt-0.5">
                    {t("admin.crossFailed", { time: fmtTime(crossAttempt) })}
                  </div>
                ) : null}
              </div>
              <button
                type="button"
                onClick={toggleCross}
                disabled={crossEnabled == null}
                aria-pressed={!!crossEnabled}
                className={`shrink-0 w-14 h-8 rounded-full transition relative ${
                  crossEnabled ? "bg-accent" : "bg-border"
                }`}
              >
                <span
                  className={`absolute top-1 w-6 h-6 rounded-full bg-white transition-all ${
                    crossEnabled ? "start-7" : "start-1"
                  }`}
                />
              </button>
            </div>

            {historyInfo ? (
              <div className="rounded-2xl border border-border bg-surface p-4">
                <div className="font-bold text-sm">{t("admin.historyTitle")}</div>
                <div className="text-xs text-text2 mt-0.5 num">
                  {t("admin.historyLine", {
                    n: historyInfo.count,
                    day: historyInfo.lastDay,
                    sell: historyInfo.lastSell.toLocaleString("en-US"),
                    src: t(historyInfo.lastSrc === "live" ? "admin.historyLive" : "admin.historySeed"),
                  })}
                </div>
                <div className="text-xs text-text2 mt-0.5">{t("admin.historyNote")}</div>
              </div>
            ) : null}

            <div className="rounded-3xl border border-border bg-surface overflow-hidden shadow-sm">
              <div className="bg-gradient-to-l from-deep via-accent to-deep text-white p-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="font-black flex items-center gap-2">
                    <BarChart3 size={19} />
                    {t("admin.stats")}
                  </div>
                  <button
                    type="button"
                    onClick={loadStats}
                    disabled={statsLoading}
                    className="rounded-full bg-white/15 hover:bg-white/25 px-3 py-1.5 text-xs font-bold disabled:opacity-60 inline-flex items-center gap-1.5"
                  >
                    <RefreshCw size={13} className={statsLoading ? "animate-spin" : ""} />
                    {t("admin.statsLoad")}
                  </button>
                </div>
                {stats?.generatedAt ? (
                  <div className="mt-2 text-[11px] text-white/75">
                    {t("admin.statsAsOf", { time: fmtTime(stats.generatedAt) })}
                  </div>
                ) : null}
                {stats ? (
                  <div className="mt-4 flex items-end justify-between gap-3">
                    <div>
                      <div className="text-xs text-white/75">{t("admin.statsToday")}</div>
                      <div className="font-black text-5xl leading-none num">
                        {stats.days.slice(-1)[0]?.uniques ?? 0}
                      </div>
                      <div className="text-xs text-white/80 mt-1">
                        {t("admin.statsUniques")} ·{" "}
                        <span className="num">{stats.days.slice(-1)[0]?.visits ?? 0}</span>{" "}
                        {t("admin.statsVisits")}
                      </div>
                    </div>
                    <div className="rounded-2xl bg-white/12 px-3 py-2 text-center">
                      <BellRing size={17} className="mx-auto" />
                      <div className="font-black text-xl num">{stats.pushSubscribers}</div>
                      <div className="text-[10px] text-white/75">{t("admin.statsSubs")}</div>
                    </div>
                  </div>
                ) : null}
              </div>
              {stats
                ? (() => {
                    const flag = (c: string) =>
                      /^[A-Z]{2}$/.test(c)
                        ? String.fromCodePoint(...[...c].map((ch) => 127397 + ch.charCodeAt(0)))
                        : "🌐";
                    const fmtDay = (day: string) =>
                      new Intl.DateTimeFormat(locale === "ar" ? "ar-SD-u-nu-latn" : "en-GB", {
                        weekday: "short",
                        day: "numeric",
                        month: "short",
                        timeZone: "UTC",
                      }).format(new Date(`${day}T12:00:00Z`));
                    const windows = [
                      { key: "today", label: t("admin.statsToday"), slice: stats.days.slice(-1), strong: true },
                      { key: "last7", label: t("admin.stats7"), slice: stats.days.slice(-7), strong: false },
                      { key: "last30", label: t("admin.stats30"), slice: stats.days, strong: false },
                    ];
                    const since =
                      stats.countingSince ??
                      stats.days.find((d) => d.visits > 0)?.day ??
                      stats.days[stats.days.length - 1]?.day;
                    const total7 = windows[1].slice.reduce((a, d) => a + d.visits, 0);
                    const total30 = windows[2].slice.reduce((a, d) => a + d.visits, 0);
                    const last7 = stats.days.slice(-7);
                    const best = last7.reduce<(typeof last7)[number] | null>(
                      (b, d) => (b === null || d.uniques > b.uniques ? d : b),
                      null,
                    );
                    const maxUniques = Math.max(1, ...last7.map((d) => d.uniques));
                    return (
                      <div className="p-4 space-y-5">
                        <div className="text-[11px] leading-relaxed text-text2">
                          <div className="num">{t("admin.statsSince", { day: since ?? "" })}</div>
                          {total7 === total30 && total30 > 0 ? (
                            <div>{t("admin.statsSinceSame")}</div>
                          ) : null}
                        </div>
                        {windows.map((w) => {
                          const visits = w.slice.reduce((a, d) => a + d.visits, 0);
                          const uniques = w.slice.reduce((a, d) => a + d.uniques, 0);
                          const perVisitor = uniques > 0 ? (visits / uniques).toFixed(1) : "—";
                          const countryEntries = Object.entries(
                            w.slice.reduce<Record<string, number>>((acc, d) => {
                              for (const [c, n] of Object.entries(d.countries))
                                acc[c] = (acc[c] ?? 0) + n;
                              return acc;
                            }, {}),
                          ).sort((a, b) => b[1] - a[1]);
                          const topCountries = countryEntries.slice(0, 10);
                          const restCountries = countryEntries
                            .slice(10)
                            .reduce((a, [, n]) => a + n, 0);
                          const pathSum = (keys: string[]) =>
                            w.slice.reduce(
                              (a, d) => a + keys.reduce((x, k) => x + (d.paths[k] ?? 0), 0),
                              0,
                            );
                          const pageRows = [
                            { label: t("admin.statsPageHome"), n: pathSum(["home"]) },
                            { label: t("admin.statsPageCalc"), n: pathSum(["calculator", "/calculator"]) },
                            { label: t("admin.statsPageChart"), n: pathSum(["chart"]) },
                            { label: t("admin.statsPageInfo"), n: pathSum(["info"]) },
                            { label: t("admin.statsPageOther"), n: pathSum(["other"]) },
                            { label: t("admin.statsPageLegacy"), n: pathSum(["/"]) },
                          ].filter((r) => r.n > 0);
                          const hasLegacy = pathSum(["/"]) > 0;
                          return (
                            <section
                              key={w.key}
                              className={`rounded-3xl border p-3 space-y-3 ${
                                w.strong ? "border-accent bg-accent/5" : "border-border bg-bg"
                              }`}
                            >
                              <div className="flex items-baseline justify-between gap-2">
                                <h3 className={`font-black ${w.strong ? "text-base text-accent" : "text-sm"}`}>
                                  {w.label}
                                </h3>
                                <span className="text-[10px] text-text2 num">
                                  {t("admin.statsRange", {
                                    from: w.slice[0]?.day ?? "",
                                    to: w.slice[w.slice.length - 1]?.day ?? "",
                                  })}
                                </span>
                              </div>
                              <div className="grid grid-cols-3 gap-2 text-center">
                                <div className="rounded-2xl bg-surface border border-border px-1 py-2">
                                  <div className={`font-black num text-accent ${w.strong ? "text-3xl" : "text-2xl"}`}>
                                    {uniques.toLocaleString("en-US")}
                                  </div>
                                  <div className="text-[10px] text-text2">{t("admin.statsUniques")}</div>
                                </div>
                                <div className="rounded-2xl bg-surface border border-border px-1 py-2">
                                  <div className={`font-black num ${w.strong ? "text-3xl" : "text-2xl"}`}>
                                    {visits.toLocaleString("en-US")}
                                  </div>
                                  <div className="text-[10px] text-text2">{t("admin.statsVisits")}</div>
                                </div>
                                <div className="rounded-2xl bg-surface border border-border px-1 py-2">
                                  <div className={`font-black num ${w.strong ? "text-3xl" : "text-2xl"}`} dir="ltr">
                                    {perVisitor}
                                  </div>
                                  <div className="text-[10px] text-text2">{t("admin.statsPerVisitor")}</div>
                                </div>
                              </div>
                              {visits === 0 ? (
                                <p className="text-[11px] text-text2">{t("admin.statsNoData")}</p>
                              ) : (
                                <>
                                  <div>
                                    <div className="text-xs font-black mb-2 flex items-center gap-1.5">
                                      <Globe2 size={14} className="text-accent" />
                                      {t("admin.statsCountriesWindow")}
                                    </div>
                                    <div className="space-y-1.5">
                                      {topCountries.map(([c, n]) => (
                                        <div key={c} className="flex items-center gap-2 text-xs">
                                          <span className="w-14 shrink-0 font-bold">
                                            {flag(c)} {c}
                                          </span>
                                          <div className="flex-1 h-2.5 rounded-full bg-surface border border-border overflow-hidden">
                                            <div
                                              className="h-full rounded-full bg-gradient-to-l from-accent to-gold"
                                              style={{ width: `${Math.max(3, (n / Math.max(1, visits)) * 100)}%` }}
                                            />
                                          </div>
                                          <span className="w-20 shrink-0 text-end text-text2">
                                            <span className="num font-bold text-text">
                                              {n.toLocaleString("en-US")}
                                            </span>{" "}
                                            ·{" "}
                                            <span className="num">
                                              {Math.round((n / Math.max(1, visits)) * 100)}%
                                            </span>
                                          </span>
                                        </div>
                                      ))}
                                      {restCountries > 0 ? (
                                        <div className="text-[11px] text-text2 num">
                                          {t("admin.statsOtherCountries", {
                                            n: restCountries.toLocaleString("en-US"),
                                          })}
                                        </div>
                                      ) : null}
                                    </div>
                                  </div>
                                  <div>
                                    <div className="text-xs font-black mb-2">{t("admin.statsPagesWindow")}</div>
                                    <div className="space-y-1.5">
                                      {pageRows.map((r) => (
                                        <div key={r.label} className="flex items-center gap-2 text-xs">
                                          <span className="w-32 shrink-0 font-bold">{r.label}</span>
                                          <div className="flex-1 h-2.5 rounded-full bg-surface border border-border overflow-hidden">
                                            <div
                                              className="h-full rounded-full bg-gradient-to-l from-deep to-accent"
                                              style={{ width: `${Math.max(3, (r.n / Math.max(1, visits)) * 100)}%` }}
                                            />
                                          </div>
                                          <span className="w-20 shrink-0 text-end text-text2">
                                            <span className="num font-bold text-text">
                                              {r.n.toLocaleString("en-US")}
                                            </span>{" "}
                                            ·{" "}
                                            <span className="num">
                                              {Math.round((r.n / Math.max(1, visits)) * 100)}%
                                            </span>
                                          </span>
                                        </div>
                                      ))}
                                    </div>
                                    {hasLegacy ? (
                                      <p className="mt-1.5 text-[10px] leading-relaxed text-text2">
                                        {t("admin.statsPagesLegacyNote")}
                                      </p>
                                    ) : null}
                                  </div>
                                </>
                              )}
                            </section>
                          );
                        })}
                        <div>
                          <div className="text-xs font-black mb-2 flex items-center gap-1.5">
                            <Users size={14} className="text-accent" />
                            {t("admin.statsDaily")}
                          </div>
                          <div className="flex items-end gap-1.5 h-28" dir="ltr">
                            {last7.map((d) => (
                              <div key={d.day} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                                <div className="text-[10px] font-black num">{d.uniques}</div>
                                <div
                                  className={`w-full max-w-9 rounded-t-lg transition-all ${
                                    best && d.day === best.day
                                      ? "bg-gradient-to-t from-gold to-accent"
                                      : "bg-gradient-to-t from-deep to-accent"
                                  }`}
                                  style={{ height: `${Math.max(4, (d.uniques / maxUniques) * 72)}px` }}
                                />
                                <div className="text-[9px] text-text2 num">
                                  {d.day.slice(8)}/{d.day.slice(5, 7)}
                                </div>
                              </div>
                            ))}
                          </div>
                          <table className="w-full mt-3 text-xs">
                            <thead>
                              <tr className="text-text2 border-b border-border">
                                <th className="text-start py-1.5 font-bold">{t("admin.statsDaily")}</th>
                                <th className="text-end py-1.5 font-bold">{t("admin.statsUniques")}</th>
                                <th className="text-end py-1.5 font-bold">{t("admin.statsVisits")}</th>
                              </tr>
                            </thead>
                            <tbody>
                              {[...last7].reverse().map((d) => (
                                <tr
                                  key={d.day}
                                  className={`border-b border-border/60 ${
                                    best && d.day === best.day ? "font-black text-accent" : ""
                                  }`}
                                >
                                  <td className="py-1.5 num">
                                    {fmtDay(d.day)} · {d.day}
                                  </td>
                                  <td className="py-1.5 text-end num">{d.uniques.toLocaleString("en-US")}</td>
                                  <td className="py-1.5 text-end num">{d.visits.toLocaleString("en-US")}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                          {best && best.uniques > 0 ? (
                            <p className="mt-2 text-[11px] font-bold text-accent num">
                              {t("admin.statsBestDay", {
                                day: fmtDay(best.day),
                                n: best.uniques.toLocaleString("en-US"),
                              })}
                            </p>
                          ) : null}
                        </div>
                        <p className="text-[11px] leading-relaxed text-text2">
                          {t("admin.statsWindowNote")}
                        </p>
                      </div>
                    );
                  })()
                : null}
            </div>
            <div className="rounded-3xl border border-accent/30 bg-gradient-to-br from-accent/5 to-deep/10 p-5 sm:p-7 grid grid-cols-1 sm:grid-cols-2 gap-5">
              <label className="block">
                <span className="font-mono text-[10px] tracking-[0.3em] uppercase text-text2">
                  {t("admin.bkSell")}
                </span>
                <input
                  type="text"
                  inputMode="decimal"
                  value={bkSell}
                  onChange={(e) => setBkSell(e.target.value.replace(/[^\d.]/g, ""))}
                  dir="ltr"
                  className="mt-2 w-full bg-transparent font-display font-extrabold text-4xl sm:text-6xl tnum tracking-tight outline-none"
                />
              </label>
              <label className="block">
                <span className="font-mono text-[10px] tracking-[0.3em] uppercase text-text2">
                  {t("admin.bkBuy")}
                </span>
                <input
                  type="text"
                  inputMode="decimal"
                  value={bkBuy}
                  onChange={(e) => setBkBuy(e.target.value.replace(/[^\d.]/g, ""))}
                  dir="ltr"
                  className="mt-2 w-full bg-transparent font-display font-extrabold text-3xl sm:text-4xl tnum tracking-tight outline-none"
                />
              </label>
            </div>

            <section className="rounded-2xl border border-border bg-surface overflow-hidden">
              <div className="px-5 py-4 border-b border-border flex items-start justify-between gap-3 flex-wrap">
                <div>
                  <h2 className="font-bold text-sm">{t("admin.currencies")}</h2>
                  <p className="text-xs text-text2 mt-0.5">{t("admin.currenciesHint")}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setDialogOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-accent/40 bg-accent/10 text-accent px-3 py-1.5 text-xs font-bold hover:bg-accent/20 transition active:scale-95"
                  >
                    <Plus size={14} />
                    {t("admin.addCurrency")}
                  </button>
                </div>
              </div>
              <ul className="divide-y divide-border">
                {order.map((code, i) => {
                  const c = byCode.get(code);
                  if (!c) return null;
                  const isDisabled = disabled.has(code);
                  const isUsd = code === USD;
                  const atTop = i === 0;
                  const atBottom = i === order.length - 1;
                  return (
                    <li
                      key={code}
                      className={
                        "flex items-center gap-2 sm:gap-3 px-3 sm:px-4 py-3 transition " +
                        (isDisabled ? "opacity-50" : "")
                      }
                    >
                      <div className="flex flex-col">
                        <button
                          type="button"
                          aria-label={t("admin.moveUp")}
                          title={t("admin.moveUp")}
                          disabled={atTop}
                          onClick={() => move(code, -1)}
                          className="w-7 h-5 grid place-items-center rounded-t-md border border-border bg-bg hover:border-accent hover:text-accent disabled:opacity-30 disabled:cursor-not-allowed transition active:scale-95"
                        >
                          <ArrowUp size={12} />
                        </button>
                        <button
                          type="button"
                          aria-label={t("admin.moveDown")}
                          title={t("admin.moveDown")}
                          disabled={atBottom}
                          onClick={() => move(code, 1)}
                          className="w-7 h-5 grid place-items-center rounded-b-md border border-t-0 border-border bg-bg hover:border-accent hover:text-accent disabled:opacity-30 disabled:cursor-not-allowed transition active:scale-95"
                        >
                          <ArrowDown size={12} />
                        </button>
                      </div>

                      <div className="flex-1 min-w-0 flex items-center gap-2">
                        <span className="text-xl sm:text-2xl shrink-0">{c.flag}</span>
                        <div className="min-w-0">
                          <div className="text-sm font-bold truncate">
                            {locale === "ar" ? c.nameAr : c.name}
                          </div>
                          <div className="font-mono text-[10px] tracking-wider uppercase text-text2">
                            {c.code}
                          </div>
                        </div>
                      </div>

                      <div
                        aria-label={t("admin.rate")}
                        title={t("admin.rate")}
                        dir="ltr"
                        className="w-20 sm:w-28 rounded-lg px-2 sm:px-3 py-2 bg-bg border border-border font-mono text-sm tnum text-center text-text2"
                      >
                        {c.rateToUsd.toFixed(4)}
                      </div>

                      <button
                        type="button"
                        aria-label={
                          isUsd
                            ? t("admin.usdLocked")
                            : isDisabled
                              ? t("admin.disabled")
                              : t("admin.enabled")
                        }
                        title={
                          isUsd
                            ? t("admin.usdLocked")
                            : isDisabled
                              ? t("admin.disabled")
                              : t("admin.enabled")
                        }
                        disabled={isUsd}
                        onClick={() => toggleDisabled(code)}
                        className={
                          "w-9 h-9 grid place-items-center rounded-lg border transition active:scale-95 " +
                          (isUsd
                            ? "border-border bg-bg text-text2 cursor-not-allowed"
                            : isDisabled
                              ? "border-border bg-bg text-text2 hover:border-accent hover:text-accent"
                              : "border-accent/40 bg-accent/10 text-accent hover:bg-accent/20")
                        }
                      >
                        {isDisabled ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>

                      {isUsd ? null : (
                        <button
                          type="button"
                          aria-label={t("admin.remove")}
                          title={t("admin.remove")}
                          onClick={() => removeCurrency(code)}
                          className="w-9 h-9 grid place-items-center rounded-lg border border-border bg-bg text-text2 hover:border-red-400 hover:text-red-400 transition active:scale-95"
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>

            <div className="rounded-2xl border border-border bg-surface p-4 flex items-center justify-between gap-3">
              <div>
                <div className="font-bold text-sm">{t("admin.auto")}</div>
                <div className="text-xs text-text2 mt-0.5">
                  {autoEnabled == null ? "…" : autoEnabled ? t("admin.autoOn") : t("admin.autoOff")}
                </div>
                <div className="text-xs text-text2 mt-0.5">{t("admin.autoWindow")}</div>
                {autoStatus?.lastCheckAt ? (
                  <div className="text-xs text-text2 mt-0.5">
                    {t("admin.autoLastCheck", { time: fmtTime(autoStatus.lastCheckAt) })}
                    {autoStatus.lastOutcome
                      ? " · " +
                        t(
                          autoStatus.lastOutcome === "updated"
                            ? "admin.autoOutcomeUpdated"
                            : autoStatus.lastOutcome === "unchanged"
                              ? "admin.autoOutcomeUnchanged"
                              : autoStatus.lastOutcome === "no_price_found"
                                ? "admin.autoOutcomeNoPrice"
                                : autoStatus.lastOutcome === "fetch_failed"
                                  ? "admin.autoOutcomeFetchFailed"
                                  : autoStatus.lastOutcome === "rejected_sanity"
                                    ? "admin.autoOutcomeRejected"
                                    : "admin.autoOutcomeNoSnapshot",
                          {
                            buy: (autoStatus.lastBuy ?? 0).toLocaleString("en-US"),
                            sell: (autoStatus.lastSell ?? 0).toLocaleString("en-US"),
                          },
                        )
                      : ""}
                  </div>
                ) : (
                  <div className="text-xs text-text2 mt-0.5">{t("admin.autoNoCheck")}</div>
                )}
              </div>
              <button
                type="button"
                onClick={toggleAuto}
                disabled={autoEnabled == null}
                aria-pressed={!!autoEnabled}
                className={`shrink-0 w-14 h-8 rounded-full transition relative ${
                  autoEnabled ? "bg-accent" : "bg-border"
                }`}
              >
                <span
                  className={`absolute top-1 w-6 h-6 rounded-full bg-white transition-all ${
                    autoEnabled ? "start-7" : "start-1"
                  }`}
                />
              </button>
            </div>


            <div className="rounded-2xl border border-border bg-surface p-4 flex items-center justify-between gap-3">
              <div>
                <div className="font-bold text-sm">{t("admin.cross")}</div>
                <div className="text-xs text-text2 mt-0.5">
                  {crossEnabled == null ? "…" : crossEnabled ? t("admin.crossOn") : t("admin.crossOff")}
                </div>
                {crossLast ? (
                  <div className="text-xs text-text2 mt-0.5">
                    {t("admin.crossLast")}: {fmtTime(crossLast)}
                    {crossSource ? " · " + t("admin.crossSource", { source: crossSource }) : ""}
                  </div>
                ) : null}
                {crossOutcome === "failed" && crossAttempt && (!crossLast || crossAttempt > crossLast) ? (
                  <div className="text-xs font-bold text-red-400 mt-0.5">
                    {t("admin.crossFailed", { time: fmtTime(crossAttempt) })}
                  </div>
                ) : null}
              </div>
              <button
                type="button"
                onClick={toggleCross}
                disabled={crossEnabled == null}
                aria-pressed={!!crossEnabled}
                className={`shrink-0 w-14 h-8 rounded-full transition relative ${
                  crossEnabled ? "bg-accent" : "bg-border"
                }`}
              >
                <span
                  className={`absolute top-1 w-6 h-6 rounded-full bg-white transition-all ${
                    crossEnabled ? "start-7" : "start-1"
                  }`}
                />
              </button>
            </div>

            {historyInfo ? (
              <div className="rounded-2xl border border-border bg-surface p-4">
                <div className="font-bold text-sm">{t("admin.historyTitle")}</div>
                <div className="text-xs text-text2 mt-0.5 num">
                  {t("admin.historyLine", {
                    n: historyInfo.count,
                    day: historyInfo.lastDay,
                    sell: historyInfo.lastSell.toLocaleString("en-US"),
                    src: t(historyInfo.lastSrc === "live" ? "admin.historyLive" : "admin.historySeed"),
                  })}
                </div>
                <div className="text-xs text-text2 mt-0.5">{t("admin.historyNote")}</div>
              </div>
            ) : null}

            <div className="rounded-3xl border border-border bg-surface overflow-hidden shadow-sm">
              <div className="bg-gradient-to-l from-deep via-accent to-deep text-white p-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="font-black flex items-center gap-2">
                    <BarChart3 size={19} />
                    {t("admin.stats")}
                  </div>
                  <button
                    type="button"
                    onClick={loadStats}
                    disabled={statsLoading}
                    className="rounded-full bg-white/15 hover:bg-white/25 px-3 py-1.5 text-xs font-bold disabled:opacity-60 inline-flex items-center gap-1.5"
                  >
                    <RefreshCw size={13} className={statsLoading ? "animate-spin" : ""} />
                    {t("admin.statsLoad")}
                  </button>
                </div>
                {stats?.generatedAt ? (
                  <div className="mt-2 text-[11px] text-white/75">
                    {t("admin.statsAsOf", { time: fmtTime(stats.generatedAt) })}
                  </div>
                ) : null}
                {stats ? (
                  <div className="mt-4 flex items-end justify-between gap-3">
                    <div>
                      <div className="text-xs text-white/75">{t("admin.statsToday")}</div>
                      <div className="font-black text-5xl leading-none num">
                        {stats.days.slice(-1)[0]?.uniques ?? 0}
                      </div>
                      <div className="text-xs text-white/80 mt-1">
                        {t("admin.statsUniques")} ·{" "}
                        <span className="num">{stats.days.slice(-1)[0]?.visits ?? 0}</span>{" "}
                        {t("admin.statsVisits")}
                      </div>
                    </div>
                    <div className="rounded-2xl bg-white/12 px-3 py-2 text-center">
                      <BellRing size={17} className="mx-auto" />
                      <div className="font-black text-xl num">{stats.pushSubscribers}</div>
                      <div className="text-[10px] text-white/75">{t("admin.statsSubs")}</div>
                    </div>
                  </div>
                ) : null}
              </div>
              {stats ? (
                <div className="p-4 space-y-4">
                  <div className="grid grid-cols-2 gap-2 text-center">
                    {[
                      { label: t("admin.stats7"), slice: stats.days.slice(-7) },
                      { label: t("admin.stats30"), slice: stats.days },
                    ].map((b) => (
                      <div key={b.label} className="rounded-2xl bg-bg border border-border px-2 py-3">
                        <div className="text-[11px] text-text2 font-bold">{b.label}</div>
                        <div className="font-black text-2xl num text-accent">
                          {b.slice.reduce((a, d) => a + d.uniques, 0)}
                        </div>
                        <div className="text-[11px] text-text2">
                          {t("admin.statsUniques")} ·{" "}
                          <span className="num">{b.slice.reduce((a, d) => a + d.visits, 0)}</span>{" "}
                          {t("admin.statsVisits")}
                        </div>
                      </div>
                    ))}
                  </div>
                  <p className="text-[11px] leading-relaxed text-text2">{t("admin.statsWindowNote")}</p>
                  <p className="text-[11px] text-text2 num">
                    {t("admin.statsPaths", {
                      calc: stats.days
                        .reduce((a, d) => a + (d.paths["/calculator"] ?? 0), 0)
                        .toLocaleString("en-US"),
                      other: stats.days
                        .reduce((a, d) => a + (d.paths["/"] ?? 0), 0)
                        .toLocaleString("en-US"),
                    })}
                  </p>
                  <div>
                    <div className="text-xs font-black mb-2 flex items-center gap-1.5">
                      <Users size={14} className="text-accent" />
                      {t("admin.stats7")}
                    </div>
                    <div className="flex items-end gap-1.5 h-28" dir="ltr">
                      {stats.days.slice(-7).map((d) => {
                        const max = Math.max(1, ...stats.days.slice(-7).map((x) => x.uniques));
                        return (
                          <div key={d.day} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                            <div className="text-[10px] font-black num">{d.uniques}</div>
                            <div
                              className="w-full max-w-9 rounded-t-lg bg-gradient-to-t from-deep to-accent transition-all"
                              style={{ height: `${Math.max(4, (d.uniques / max) * 72)}px` }}
                            />
                            <div className="text-[9px] text-text2 num">{d.day.slice(8)}/{d.day.slice(5, 7)}</div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs font-black mb-2 flex items-center gap-1.5">
                      <Globe2 size={14} className="text-accent" />
                      {t("admin.statsCountries")}
                    </div>
                    <div className="space-y-2">
                      {(() => {
                        const entries = Object.entries(
                          stats.days.reduce<Record<string, number>>((acc, d) => {
                            for (const [c, n] of Object.entries(d.countries))
                              acc[c] = (acc[c] ?? 0) + n;
                            return acc;
                          }, {}),
                        ).sort((a, b) => b[1] - a[1]).slice(0, 6);
                        const total = Math.max(
                          1,
                          stats.days.reduce(
                            (a, d) => a + Object.values(d.countries).reduce((x, n) => x + n, 0),
                            0,
                          ),
                        );
                        const flag = (c: string) =>
                          /^[A-Z]{2}$/.test(c)
                            ? String.fromCodePoint(...[...c].map((ch) => 127397 + ch.charCodeAt(0)))
                            : "🌐";
                        return entries.map(([c, n]) => (
                          <div key={c} className="flex items-center gap-2 text-xs">
                            <span className="w-14 shrink-0 font-bold">{flag(c)} {c}</span>
                            <div className="flex-1 h-2.5 rounded-full bg-bg border border-border overflow-hidden">
                              <div
                                className="h-full rounded-full bg-gradient-to-l from-accent to-gold"
                                style={{ width: `${Math.max(3, (n / total) * 100)}%` }}
                              />
                            </div>
                            <span className="w-16 shrink-0 text-end text-text2">
                              <span className="num font-bold text-text">{n}</span> ·{" "}
                              <span className="num">{Math.round((n / total) * 100)}%</span>
                            </span>
                          </div>
                        ));
                      })()}
                    </div>
                  </div>
                </div>
              ) : null}
            </div>

            <button
              type="button"
              disabled={saving}
              onClick={save}
              className="w-full rounded-xl bg-accent hover:bg-deep disabled:opacity-60 text-white font-bold py-4 transition inline-flex items-center justify-center gap-2 text-base"
            >
              <Save size={18} />
              {saving ? t("admin.saving") : t("admin.save")}
            </button>
          </div>
        )}
      </main>
      <SiteFooter />

      {dialogOpen ? (
        <AddCurrencyDialog
          existingCodes={existingCodes}
          onCancel={() => setDialogOpen(false)}
          onAdd={(c) => {
            addCurrency(c);
            setDialogOpen(false);
          }}
        />
      ) : null}
    </>
  );
}

function AddCurrencyDialog({
  existingCodes,
  onCancel,
  onAdd,
}: {
  existingCodes: Set<string>;
  onCancel: () => void;
  onAdd: (c: Currency) => void;
}) {
  const { t } = useLocale();
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [nameAr, setNameAr] = useState("");
  const [flag, setFlag] = useState("");

  const normalizedCode = code.trim().toUpperCase();
  const codeTaken = normalizedCode.length > 0 && existingCodes.has(normalizedCode);
  const [codeCheck, setCodeCheck] = useState<{
    code: string;
    supported: boolean | null;
    rateToUsd?: number;
  } | null>(null);

  useEffect(() => {
    if (normalizedCode.length < 3 || codeTaken) {
      setCodeCheck(null);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(() => {
      fetch(`/api/cross?code=${encodeURIComponent(normalizedCode)}`)
        .then((r) => r.json())
        .then((d) => {
          if (cancelled) return;
          setCodeCheck({
            code: normalizedCode,
            supported: typeof d.supported === "boolean" ? d.supported : null,
            rateToUsd: typeof d.rateToUsd === "number" ? d.rateToUsd : undefined,
          });
        })
        .catch(() => {
          if (!cancelled) setCodeCheck({ code: normalizedCode, supported: null });
        });
    }, 450);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [normalizedCode, codeTaken]);

  const checked = codeCheck?.code === normalizedCode ? codeCheck : null;
  const canSubmit =
    normalizedCode.length >= 3 &&
    normalizedCode.length <= 6 &&
    !codeTaken &&
    checked?.supported === true &&
    name.trim().length > 0 &&
    nameAr.trim().length > 0 &&
    flag.trim().length > 0;

  function submit() {
    if (!canSubmit) return;
    onAdd({
      code: normalizedCode,
      name: name.trim(),
      nameAr: nameAr.trim(),
      flag: flag.trim(),
      // real global rate from the check; the worker re-applies the full
      // table on save and keeps it updated automatically afterwards
      rateToUsd: checked?.rateToUsd ?? 1,
    });
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 grid place-items-center p-4 bg-black/60 backdrop-blur-sm"
      onClick={onCancel}
    >
      <form
        onClick={(e) => e.stopPropagation()}
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        style={{ animation: "var(--animate-scale-in)" }}
        className="w-full max-w-md rounded-2xl border border-border bg-surface p-5 sm:p-6 shadow-2xl shadow-black/30 space-y-4"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="font-mono text-[10px] tracking-[0.3em] uppercase text-text2 mb-1">
              {t("admin.addCurrency")}
            </div>
            <h3 className="font-display font-extrabold text-xl">{t("admin.newCurrency")}</h3>
          </div>
          <button
            type="button"
            aria-label={t("admin.cancel")}
            onClick={onCancel}
            className="w-9 h-9 grid place-items-center rounded-lg border border-border bg-bg hover:border-accent hover:text-accent transition active:scale-95"
          >
            <X size={16} />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <label className="block col-span-2">
            <span className="font-mono text-[10px] tracking-[0.3em] uppercase text-text2">
              {t("admin.code")}
            </span>
            <input
              autoFocus
              type="text"
              value={code}
              onChange={(e) =>
                setCode(e.target.value.replace(/[^A-Za-z]/g, "").toUpperCase().slice(0, 6))
              }
              dir="ltr"
              placeholder={t("admin.codePlaceholder")}
              className="mt-1.5 w-full rounded-lg px-3 py-2 bg-bg border border-border font-mono tracking-widest outline-none focus:border-accent transition"
            />
          </label>
          <label className="block">
            <span className="font-mono text-[10px] tracking-[0.3em] uppercase text-text2">
              {t("admin.flag")}
            </span>
            <input
              type="text"
              value={flag}
              onChange={(e) => setFlag(e.target.value)}
              placeholder={t("admin.flagPlaceholder")}
              className="mt-1.5 w-full rounded-lg px-3 py-2 bg-bg border border-border text-2xl text-center outline-none focus:border-accent transition"
            />
          </label>
        </div>

        {codeTaken ? <p className="text-xs text-red-400 -mt-2">{t("admin.codeTaken")}</p> : null}
        {!codeTaken && normalizedCode.length >= 3 && !checked ? (
          <p className="text-xs text-text2 -mt-2">{t("admin.codeChecking")}</p>
        ) : null}
        {!codeTaken && checked?.supported === false ? (
          <p className="text-xs text-red-400 -mt-2">{t("admin.codeUnsupported")}</p>
        ) : null}
        {!codeTaken && checked?.supported === true ? (
          <p className="text-xs text-emerald-500 -mt-2">{t("admin.codeAutoRate")}</p>
        ) : null}

        <label className="block">
          <span className="font-mono text-[10px] tracking-[0.3em] uppercase text-text2">
            {t("admin.nameEn")}
          </span>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            dir="ltr"
            placeholder={t("admin.nameEnPlaceholder")}
            className="mt-1.5 w-full rounded-lg px-3 py-2 bg-bg border border-border outline-none focus:border-accent transition"
          />
        </label>

        <label className="block">
          <span className="font-mono text-[10px] tracking-[0.3em] uppercase text-text2">
            {t("admin.nameAr")}
          </span>
          <input
            type="text"
            value={nameAr}
            onChange={(e) => setNameAr(e.target.value)}
            dir="rtl"
            placeholder={t("admin.nameArPlaceholder")}
            className="mt-1.5 w-full rounded-lg px-3 py-2 bg-bg border border-border outline-none focus:border-accent transition"
          />
        </label>

        <div className="flex items-center gap-2 pt-2">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 rounded-xl border border-border bg-bg hover:border-accent hover:text-accent font-bold py-2.5 transition active:scale-95"
          >
            {t("admin.cancel")}
          </button>
          <button
            type="submit"
            disabled={!canSubmit}
            className="flex-1 rounded-xl bg-accent hover:bg-deep disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold py-2.5 transition inline-flex items-center justify-center gap-1.5 active:scale-95"
          >
            <Plus size={16} />
            {t("admin.add")}
          </button>
        </div>
      </form>
    </div>
  );
}
