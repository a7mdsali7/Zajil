"use client";

import type { ChangeMap, Currency } from "@/lib/types";
import { CurrencyCard } from "./CurrencyCard";

export function CurrencyGrid({
  currencies,
  bkUsd,
  changes,
}: {
  currencies: Currency[];
  bkUsd: number;
  changes: ChangeMap;
}) {
  const others = currencies.filter((c) => c.code !== "USD");
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
      {others.map((c, i) => {
        const price = bkUsd * c.rateToUsd;
        return (
          <CurrencyCard
            key={c.code}
            currency={c}
            priceInSdg={price}
            change={changes[c.code] ?? "same"}
            index={i}
          />
        );
      })}
    </div>
  );
}
