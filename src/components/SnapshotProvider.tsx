"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { DEFAULT_BK_USD, currencyPool, seedCurrencies } from "@/lib/currencies";
import { storage } from "@/lib/storage";
import { mirrorToIdb } from "@/lib/storage/idb-mirror";
import { fetchFxRates } from "@/lib/fxRates";
import { loadTheme, saveTheme, type Theme } from "@/lib/theme";
import type { ChangeMap, PriceSnapshot } from "@/lib/types";
import { useLocale } from "@/lib/i18n/context";
import { useToast } from "./Toast";
import { loadLastSell, loadNotifyPrefs, saveLastSell, showPriceNotification } from "@/lib/notify";
import { formatInt } from "@/lib/utils";

const FX_REFRESH_MS = 30 * 60 * 1000;

type SnapshotCtx = {
  ready: boolean;
  snapshot: PriceSnapshot;
  previous: PriceSnapshot | null;
  prevBkUsd: number | null;
  online: boolean;
  theme: Theme;
  toggleTheme: () => void;
  handleSaved: (next: PriceSnapshot) => void;
  changes: ChangeMap;
};

const Ctx = createContext<SnapshotCtx | null>(null);

const INITIAL_SNAPSHOT: PriceSnapshot = {
  bkUsd: DEFAULT_BK_USD,
  updatedAt: 0,
  currencies: seedCurrencies(),
};

export function SnapshotProvider({ children }: { children: React.ReactNode }) {
  const { show } = useToast();
  const { t, locale } = useLocale();
  const [theme, setTheme] = useState<Theme>("dark");
  const [snapshot, setSnapshot] = useState<PriceSnapshot>(INITIAL_SNAPSHOT);
  const [previous, setPrevious] = useState<PriceSnapshot | null>(null);
  const [online, setOnline] = useState(true);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const th = loadTheme();
    setTheme(th);
    document.documentElement.classList.toggle("dark", th === "dark");
    setOnline(navigator.onLine);

    (async () => {
      const { current, previous } = await storage.load();
      if (current) {
        setSnapshot(current);
        setPrevious(previous);
      } else {
        setSnapshot({
          bkUsd: DEFAULT_BK_USD,
          updatedAt: Date.now(),
          currencies: seedCurrencies(),
        });
      }
      setReady(true);
    })();

    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  useEffect(() => {
    if (!ready || !snapshot.updatedAt) return;
    const sell = snapshot.bkUsdSell ?? snapshot.bkUsd;
    const last = loadLastSell();
    if (last == null) {
      saveLastSell(sell);
      return;
    }
    if (sell === last) return;
    const prefs = loadNotifyPrefs();
    const diff = sell - last;
    saveLastSell(sell);
    if (prefs.up || prefs.down) { // single on/off switch covers both directions
      const pctNum = ((Math.abs(diff) / last) * 100).toFixed(2).replace(/\.?0+$/, "");
      const pct =
        locale === "ar"
          ? pctNum.replace(/[0-9]/g, (d) => "٠١٢٣٤٥٦٧٨٩"[Number(d)]).replace(".", "٫")
          : pctNum;
      const body = t("notify.body", {
        new: formatInt(sell, locale),
        old: formatInt(last, locale),
        diff: `${diff > 0 ? "+" : "−"}${formatInt(Math.abs(diff), locale)}`,
        pct,
      });
      void showPriceNotification(
        `${t(diff > 0 ? "notify.upTitle" : "notify.downTitle")} ${formatInt(sell, locale)} ${locale === "ar" ? "ج.س" : "SDG"}`,
        body,
        diff > 0 ? "zajil-price-up" : "zajil-price-down",
      );
    }
  }, [ready, snapshot, t, locale]);

  useEffect(() => {
    if (ready && !online) show(t("toast.offline"), "info");
  }, [online, ready, show, t]);

  useEffect(() => {
    if (!ready || !online) return;
    let cancelled = false;
    const id = setInterval(async () => {
      try {
        const { current } = await storage.load();
        if (cancelled || !current) return;
        setSnapshot((prev) => {
          if (prev.updatedAt === current.updatedAt) return prev;
          setPrevious(prev);
          return current;
        });
      } catch {
        // network blip — keep current data
      }
    }, 30000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [ready, online]);

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;

    const applyRates = (rates: Record<string, number>) => {
      setSnapshot((prev) => {
        const next: PriceSnapshot = {
          ...prev,
          currencies: prev.currencies.map((c) => {
            const r = rates[c.code];
            return r && r > 0 ? { ...c, rateToUsd: r } : c;
          }),
        };
        void mirrorToIdb(next);
        return next;
      });
    };

    const run = async () => {
      if (!navigator.onLine) return;
      const result = await fetchFxRates();
      if (cancelled || !result) return;
      applyRates(result.rates);
    };

    run();
    const id = setInterval(run, FX_REFRESH_MS);
    const onOnline = () => run();
    window.addEventListener("online", onOnline);
    return () => {
      cancelled = true;
      clearInterval(id);
      window.removeEventListener("online", onOnline);
    };
  }, [ready]);

  const toggleTheme = useCallback(() => {
    setTheme((cur) => {
      const next: Theme = cur === "dark" ? "light" : "dark";
      const apply = () => {
        document.documentElement.classList.toggle("dark", next === "dark");
        saveTheme(next);
      };
      const doc = document as Document & { startViewTransition?: (cb: () => void) => void };
      if (typeof doc.startViewTransition === "function") {
        doc.startViewTransition(apply);
      } else {
        apply();
      }
      return next;
    });
  }, []);

  const handleSaved = useCallback((next: PriceSnapshot) => {
    setSnapshot((prev) => {
      setPrevious(prev);
      return next;
    });
  }, []);

  const changes: ChangeMap = useMemo(() => {
    if (!previous) return {};
    const m: ChangeMap = {};
    const nextRates = new Map(currencyPool(snapshot).map((c) => [c.code, c.rateToUsd]));
    const prevRates = new Map(currencyPool(previous).map((c) => [c.code, c.rateToUsd]));
    const codes = new Set<string>([...nextRates.keys(), ...prevRates.keys()]);
    for (const code of codes) {
      const newPrice = snapshot.bkUsd * (nextRates.get(code) ?? prevRates.get(code) ?? 0);
      const oldPrice = previous.bkUsd * (prevRates.get(code) ?? nextRates.get(code) ?? 0);
      const diff = newPrice - oldPrice;
      m[code] = diff > 0.001 ? "up" : diff < -0.001 ? "down" : "same";
    }
    return m;
  }, [snapshot, previous]);

  const value: SnapshotCtx = {
    ready,
    snapshot,
    previous,
    prevBkUsd: previous ? previous.bkUsd : null,
    online,
    theme,
    toggleTheme,
    handleSaved,
    changes,
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSnapshot(): SnapshotCtx {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useSnapshot must be used inside SnapshotProvider");
  return ctx;
}
