"use client";

import type { ChangeMap, Currency } from "@/lib/types";
import { CurrencyCard } from "./CurrencyCard";

export function CurrencyGrid({
  currencies,
  bkUsdSell,
  bkUsdBuy,
  changes,
}: {
  currencies: Currency[];
  bkUsdSell: number;
  bkUsdBuy?: number;
  changes: ChangeMap;
}) {
  const others = currencies.filter((c) => c.code !== "USD");
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
      {others.map((c, i) => {
        const price = bkUsdSell * c.rateToUsd;
        const buyPrice = bkUsdBuy != null ? bkUsdBuy * c.rateToUsd : undefined;
        return (
          <CurrencyCard
            key={c.code}
            currency={c}
            priceInSdg={price}
            buyPriceInSdg={buyPrice}
            change={changes[c.code] ?? "same"}
            index={i}
          />
        );
      })}
    </div>
  );
}
