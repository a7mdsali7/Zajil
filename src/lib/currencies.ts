import type { Currency, PriceSnapshot } from "./types";

// rateToUsd = how many USD equal 1 unit of this currency.
// Formula: priceInSdg = bkUsd * rateToUsd
export const DEFAULT_CURRENCIES: Currency[] = [
  { code: "USD", name: "US Dollar",      nameAr: "دولار أمريكي", flag: "🇺🇸", rateToUsd: 1.0 },
  { code: "EUR", name: "Euro",           nameAr: "يورو",          flag: "🇪🇺", rateToUsd: 1.08 },
  { code: "GBP", name: "British Pound",  nameAr: "جنيه إسترليني", flag: "🇬🇧", rateToUsd: 1.27 },
  { code: "SAR", name: "Saudi Riyal",    nameAr: "ريال سعودي",    flag: "🇸🇦", rateToUsd: 0.2667 },
  { code: "AED", name: "UAE Dirham",     nameAr: "درهم إماراتي",  flag: "🇦🇪", rateToUsd: 0.2723 },
  { code: "QAR", name: "Qatari Riyal",   nameAr: "ريال قطري",     flag: "🇶🇦", rateToUsd: 0.2747 },
  { code: "KWD", name: "Kuwaiti Dinar",  nameAr: "دينار كويتي",   flag: "🇰🇼", rateToUsd: 3.25 },
  { code: "EGP", name: "Egyptian Pound", nameAr: "جنيه مصري",     flag: "🇪🇬", rateToUsd: 0.0206 },
  { code: "TRY", name: "Turkish Lira",   nameAr: "ليرة تركية",    flag: "🇹🇷", rateToUsd: 0.026 },
  { code: "JPY", name: "Japanese Yen",   nameAr: "ين ياباني",     flag: "🇯🇵", rateToUsd: 0.0064 },
  { code: "CHF", name: "Swiss Franc",    nameAr: "فرنك سويسري",   flag: "🇨🇭", rateToUsd: 1.13 },
  { code: "CNY", name: "Chinese Yuan",   nameAr: "يوان صيني",     flag: "🇨🇳", rateToUsd: 0.137 },
];

export const DEFAULT_BK_USD = 3500;

export function seedCurrencies(): Currency[] {
  return DEFAULT_CURRENCIES.map((c) => ({ ...c }));
}

export function currencyPool(snapshot: Pick<PriceSnapshot, "currencies">): Currency[] {
  const list = snapshot.currencies;
  if (list && list.length > 0) return list;
  const legacy = (snapshot as unknown as { rates?: Record<string, number> }).rates;
  if (legacy && typeof legacy === "object") {
    return DEFAULT_CURRENCIES.map((c) => ({
      ...c,
      rateToUsd: typeof legacy[c.code] === "number" ? legacy[c.code] : c.rateToUsd,
    }));
  }
  return seedCurrencies();
}

export function orderedEnabledCurrencies(
  snapshot: Pick<PriceSnapshot, "order" | "disabled" | "currencies">,
): Currency[] {
  const pool = currencyPool(snapshot);
  const byCode = new Map(pool.map((c) => [c.code, c]));
  const disabled = new Set(snapshot.disabled ?? []);
  const ordered: Currency[] = [];
  const seen = new Set<string>();
  for (const code of snapshot.order ?? []) {
    const c = byCode.get(code);
    if (c && !seen.has(code)) {
      ordered.push(c);
      seen.add(code);
    }
  }
  for (const c of pool) {
    if (!seen.has(c.code)) ordered.push(c);
  }
  return ordered.filter((c) => !disabled.has(c.code));
}
