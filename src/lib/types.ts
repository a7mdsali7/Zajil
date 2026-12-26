export type Currency = {
  code: string;
  name: string;
  nameAr: string;
  flag: string;
  rateToUsd: number;
};

export type PriceSnapshot = {
  bkUsd: number;
  bkUsdBuy?: number;
  bkUsdSell?: number;
  updatedAt: number;
  currencies: Currency[];
  order?: string[];
  disabled?: string[];
};

export type ChangeDirection = "up" | "down" | "same";
export type ChangeMap = Record<string, ChangeDirection>;
