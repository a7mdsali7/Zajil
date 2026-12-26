const PRIMARY = "https://open.er-api.com/v6/latest/USD";
const FALLBACK =
  "https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json";

export type FxResult = {
  rates: Record<string, number>;
  fetchedAt: number;
};

type PrimaryResponse = {
  result?: string;
  rates?: Record<string, number>;
  time_last_update_unix?: number;
};

type FallbackResponse = {
  date?: string;
  usd?: Record<string, number>;
};

function invert(fromUsd: Record<string, number>): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [code, v] of Object.entries(fromUsd)) {
    if (typeof v === "number" && Number.isFinite(v) && v > 0) {
      out[code.toUpperCase()] = 1 / v;
    }
  }
  out.USD = 1;
  return out;
}

async function tryPrimary(): Promise<FxResult | null> {
  const res = await fetch(PRIMARY, { cache: "no-store" });
  if (!res.ok) return null;
  const data = (await res.json()) as PrimaryResponse;
  if (data.result !== "success" || !data.rates) return null;
  return {
    rates: invert(data.rates),
    fetchedAt: (data.time_last_update_unix ?? Math.floor(Date.now() / 1000)) * 1000,
  };
}

async function tryFallback(): Promise<FxResult | null> {
  const res = await fetch(FALLBACK, { cache: "no-store" });
  if (!res.ok) return null;
  const data = (await res.json()) as FallbackResponse;
  if (!data.usd) return null;
  return {
    rates: invert(data.usd),
    fetchedAt: data.date ? new Date(data.date).getTime() : Date.now(),
  };
}

export async function fetchFxRates(): Promise<FxResult | null> {
  try {
    const primary = await tryPrimary();
    if (primary) return primary;
  } catch {
    /* fall through to fallback */
  }
  try {
    return await tryFallback();
  } catch {
    return null;
  }
}
