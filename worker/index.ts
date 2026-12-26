/// <reference types="@cloudflare/workers-types" />

interface Env {
  ASSETS: Fetcher;
  ZAJIL_KV: KVNamespace;
  ZAJIL_ADMIN_PASSWORD: string;
}

type Currency = {
  code: string;
  name: string;
  nameAr: string;
  flag: string;
  rateToUsd: number;
};

type Snapshot = {
  bkUsd: number;
  bkUsdBuy?: number;
  bkUsdSell?: number;
  updatedAt: number;
  currencies: Currency[];
  order?: string[];
  disabled?: string[];
};

type Stored = { current: Snapshot | null; previous: Snapshot | null };

const KEY = "snapshot:current";

function json(body: unknown, init?: ResponseInit) {
  return new Response(JSON.stringify(body), {
    ...init,
    headers: {
      "content-type": "application/json; charset=utf-8",
      ...(init?.headers ?? {}),
    },
  });
}

function isValidCurrency(x: unknown): x is Currency {
  if (!x || typeof x !== "object") return false;
  const c = x as Partial<Currency>;
  if (typeof c.code !== "string" || c.code.length === 0 || c.code.length > 8) return false;
  if (typeof c.name !== "string" || c.name.length === 0) return false;
  if (typeof c.nameAr !== "string" || c.nameAr.length === 0) return false;
  if (typeof c.flag !== "string" || c.flag.length === 0) return false;
  if (typeof c.rateToUsd !== "number" || !Number.isFinite(c.rateToUsd) || c.rateToUsd < 0) return false;
  return true;
}

function isValidSnapshot(x: unknown): x is Snapshot {
  if (!x || typeof x !== "object") return false;
  const s = x as Partial<Snapshot>;
  if (typeof s.bkUsd !== "number" || !Number.isFinite(s.bkUsd) || s.bkUsd <= 0) return false;
  if (s.bkUsdBuy !== undefined && (typeof s.bkUsdBuy !== "number" || !Number.isFinite(s.bkUsdBuy) || s.bkUsdBuy <= 0)) return false;
  if (s.bkUsdSell !== undefined && (typeof s.bkUsdSell !== "number" || !Number.isFinite(s.bkUsdSell) || s.bkUsdSell <= 0)) return false;
  if (typeof s.updatedAt !== "number" || !Number.isFinite(s.updatedAt)) return false;
  if (!Array.isArray(s.currencies) || s.currencies.length === 0) return false;
  const seenCodes = new Set<string>();
  for (const c of s.currencies) {
    if (!isValidCurrency(c)) return false;
    if (seenCodes.has(c.code)) return false;
    seenCodes.add(c.code);
  }
  if (s.order !== undefined) {
    if (!Array.isArray(s.order)) return false;
    for (const code of s.order) if (typeof code !== "string" || code.length === 0) return false;
  }
  if (s.disabled !== undefined) {
    if (!Array.isArray(s.disabled)) return false;
    for (const code of s.disabled) if (typeof code !== "string" || code.length === 0) return false;
  }
  return true;
}

async function handleGet(env: Env) {
  const stored =
    (await env.ZAJIL_KV.get<Stored>(KEY, "json")) ?? { current: null, previous: null };
  return json(stored, {
    headers: {
      "cache-control": "public, max-age=30, stale-while-revalidate=3600",
    },
  });
}

async function handlePost(request: Request, env: Env) {
  const expected = env.ZAJIL_ADMIN_PASSWORD;
  if (!expected) return json({ error: "server not configured" }, { status: 500 });

  const given = request.headers.get("x-zajil-password") ?? "";
  if (given !== expected) return json({ error: "unauthorized" }, { status: 401 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: "invalid json" }, { status: 400 });
  }

  if (!isValidSnapshot(body)) return json({ error: "invalid snapshot" }, { status: 400 });

  const existing =
    (await env.ZAJIL_KV.get<Stored>(KEY, "json")) ?? { current: null, previous: null };
  const next: Stored = { current: body, previous: existing.current };
  await env.ZAJIL_KV.put(KEY, JSON.stringify(next));
  return json({ current: next.current, previous: next.previous });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === "/api/snapshot") {
      if (request.method === "GET") return handleGet(env);
      if (request.method === "POST") return handlePost(request, env);
      return new Response("method not allowed", { status: 405 });
    }
    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;
