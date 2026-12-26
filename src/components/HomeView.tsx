"use client";

import { Header } from "./Header";
import { HeroPriceCard } from "./HeroPriceCard";
import { LiveClock } from "./LiveClock";
import { CurrencyGrid } from "./CurrencyGrid";
import { SiteFooter } from "./SiteFooter";
import { InstallAppButton } from "./InstallAppButton";
import { orderedEnabledCurrencies } from "@/lib/currencies";
import { useLocale } from "@/lib/i18n/context";
import { useSnapshot } from "./SnapshotProvider";

export function HomeView() {
  const { t, locale } = useLocale();
  const { ready, snapshot, prevBkUsd, changes } = useSnapshot();
  const visibleCurrencies = orderedEnabledCurrencies(snapshot);
  const gridCount = visibleCurrencies.filter((c) => c.code !== "USD").length;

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
        <div className="mb-6 sm:mb-8">
          <HeroPriceCard bkUsd={snapshot.bkUsdSell ?? snapshot.bkUsd} bkUsdBuy={snapshot.bkUsdBuy} prevBkUsd={prevBkUsd} updatedAt={snapshot.updatedAt} />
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
          bkUsdSell={snapshot.bkUsdSell ?? snapshot.bkUsd}
          bkUsdBuy={snapshot.bkUsdBuy}
          changes={changes}
        />
      </main>
      <SiteFooter />
    </>
  );
}
