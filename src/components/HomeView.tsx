"use client";

import { useEffect, useState } from "react";
import { Header } from "./Header";
import { HeroPriceCard } from "./HeroPriceCard";
import { LiveClock } from "./LiveClock";
import { CurrencyGrid } from "./CurrencyGrid";
import { SiteFooter } from "./SiteFooter";
import { InstallAppButton } from "./InstallAppButton";
import { orderedEnabledCurrencies } from "@/lib/currencies";
import { useLocale } from "@/lib/i18n/context";
import { useSnapshot } from "./SnapshotProvider";

const SELECTED_KEY = "zajil-main-currency";

export function HomeView() {
  const { t, locale } = useLocale();
  const { ready, snapshot, prevBkUsd, changes } = useSnapshot();
  const [selectedCode, setSelectedCode] = useState("USD");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(SELECTED_KEY);
      if (saved) setSelectedCode(saved);
    } catch {}
  }, []);

  const visibleCurrencies = orderedEnabledCurrencies(snapshot);
  const selected =
    visibleCurrencies.find((c) => c.code === selectedCode) ??
    visibleCurrencies.find((c) => c.code === "USD") ??
    visibleCurrencies[0];
  const gridCount = visibleCurrencies.filter((c) => c.code !== selected?.code).length;

  const sellUsd = snapshot.bkUsdSell ?? snapshot.bkUsd;
  const buyUsd = snapshot.bkUsdBuy;
  const heroSell = selected ? sellUsd * selected.rateToUsd : sellUsd;
  const heroBuy = selected && buyUsd != null ? buyUsd * selected.rateToUsd : undefined;
  const heroPrev = selected && prevBkUsd != null ? prevBkUsd * selected.rateToUsd : null;

  function select(code: string) {
    setSelectedCode(code);
    try {
      localStorage.setItem(SELECTED_KEY, code);
    } catch {}
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  if (!ready) {
    return (
      <div className="min-h-screen grid place-items-center">
        <div className="text-5xl animate-pulse">🕊️</div>
      </div>
    );
  }

  return (
    <>
      <Header />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
        <LiveClock />
        <div className="mb-4">
          <InstallAppButton variant="banner" />
        </div>
        <div className="mb-6 sm:mb-8" key={selected?.code}>
          <HeroPriceCard
            bkUsd={heroSell}
            bkUsdBuy={heroBuy}
            prevBkUsd={heroPrev}
            updatedAt={snapshot.updatedAt}
            flag={selected?.flag}
            title={
              selected && selected.code !== "USD"
                ? locale === "ar"
                  ? selected.nameAr
                  : selected.name
                : undefined
            }
            code={selected && selected.code !== "USD" ? selected.code : undefined}
          />
        </div>

        <div
          style={{ animation: "var(--animate-fade-up)", animationDelay: "0.1s", opacity: 0 }}
          className="flex items-baseline justify-between mb-4 px-1"
        >
          <h2 className="font-display font-extrabold text-xl sm:text-2xl">{t("main.others")}</h2>
          <span className="text-xs text-text2">
            {t("main.currencies", { n: new Intl.NumberFormat(locale === "ar" ? "ar-EG-u-nu-arab" : "en-US").format(gridCount) })}
          </span>
        </div>

        <CurrencyGrid
          currencies={visibleCurrencies}
          bkUsdSell={sellUsd}
          bkUsdBuy={buyUsd}
          changes={changes}
          excludeCode={selected?.code}
          onSelect={select}
        />
      </main>
      <SiteFooter />
    </>
  );
}
