/// <reference types="@cloudflare/workers-types" />

interface Env {
  ASSETS: Fetcher;
  ZAJIL_KV: KVNamespace;
  ZAJIL_VAPID_PRIVATE_JWK?: string;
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


// ---- Web Push (payload-less; the service worker fetches the snapshot) ----
const VAPID_PUBLIC_KEY =
  "BLOdbYoTSVnTJYWi9gvVB6XhsWFoc092_GZ6hVwPd1r4dGNAVt6VOQUIe1RiA7pWHAw42RGs8mVn0BjokNTL13k";
const VAPID_SUBJECT = "mailto:zajil.post@gmail.com";

type PushSub = {
  endpoint: string;
  prefs: { up: boolean; down: boolean };
};

function b64url(bytes: ArrayBuffer | Uint8Array): string {
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let bin = "";
  for (const b of arr) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function vapidAuthHeader(env: Env, endpoint: string): Promise<string | null> {
  if (!env.ZAJIL_VAPID_PRIVATE_JWK) return null;
  let jwk: JsonWebKey;
  try {
    jwk = JSON.parse(env.ZAJIL_VAPID_PRIVATE_JWK);
  } catch {
    return null;
  }
  const key = await crypto.subtle.importKey(
    "jwk",
    jwk,
    { name: "ECDSA", namedCurve: "P-256" },
    false,
    ["sign"],
  );
  const aud = new URL(endpoint).origin;
  const header = b64url(new TextEncoder().encode(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const payload = b64url(
    new TextEncoder().encode(
      JSON.stringify({
        aud,
        exp: Math.floor(Date.now() / 1000) + 12 * 3600,
        sub: VAPID_SUBJECT,
      }),
    ),
  );
  const signingInput = `${header}.${payload}`;
  const sig = await crypto.subtle.sign(
    { name: "ECDSA", hash: "SHA-256" },
    key,
    new TextEncoder().encode(signingInput),
  );
  return `vapid t=${signingInput}.${b64url(sig)}, k=${VAPID_PUBLIC_KEY}`;
}

async function subKey(endpoint: string): Promise<string> {
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(endpoint));
  return `pushsub:${b64url(hash)}`;
}

async function handlePushSubscribe(request: Request, env: Env) {
  let body: { subscription?: { endpoint?: string }; prefs?: { up?: boolean; down?: boolean } };
  try {
    body = await request.json();
  } catch {
    return json({ error: "invalid json" }, { status: 400 });
  }
  const endpoint = body.subscription?.endpoint;
  if (!endpoint || typeof endpoint !== "string" || !endpoint.startsWith("https://")) {
    return json({ error: "invalid subscription" }, { status: 400 });
  }
  const prefs = { up: !!body.prefs?.up, down: !!body.prefs?.down };
  const key = await subKey(endpoint);
  if (!prefs.up && !prefs.down) {
    await env.ZAJIL_KV.delete(key);
    return json({ ok: true, removed: true });
  }
  const sub: PushSub = { endpoint, prefs };
  await env.ZAJIL_KV.put(key, JSON.stringify(sub));
  return json({ ok: true });
}

async function notifyPriceChange(env: Env, oldSell: number, newSell: number) {
  const diff = newSell - oldSell;
  if (diff === 0 || !env.ZAJIL_VAPID_PRIVATE_JWK) return;
  const list = await env.ZAJIL_KV.list({ prefix: "pushsub:" });
  await Promise.all(
    list.keys.map(async ({ name }) => {
      const sub = await env.ZAJIL_KV.get<PushSub>(name, "json");
      if (!sub) return;
      if (diff > 0 && !sub.prefs.up) return;
      if (diff < 0 && !sub.prefs.down) return;
      const auth = await vapidAuthHeader(env, sub.endpoint);
      if (!auth) return;
      try {
        const res = await fetch(sub.endpoint, {
          method: "POST",
          headers: {
            Authorization: auth,
            TTL: "86400",
            Urgency: "high",
          },
        });
        if (res.status === 404 || res.status === 410) {
          await env.ZAJIL_KV.delete(name);
        }
      } catch {
        // push service unreachable — keep the subscription
      }
    }),
  );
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
  if (existing.current) {
    const oldSell = existing.current.bkUsdSell ?? existing.current.bkUsd;
    const newSell = body.bkUsdSell ?? body.bkUsd;
    await notifyPriceChange(env, oldSell, newSell);
  }
  return json({ current: next.current, previous: next.previous });
}


// ---- Auto-update from Telegram channel @sudan_xe (USD buy/sell only) ----
const AUTO_KEY = "auto:enabled";

async function isAutoEnabled(env: Env): Promise<boolean> {
  const v = await env.ZAJIL_KV.get(AUTO_KEY);
  return v !== "0";
}

async function handleAuto(request: Request, env: Env) {
  if (request.method === "GET") {
    return json({ enabled: await isAutoEnabled(env) });
  }
  const expected = env.ZAJIL_ADMIN_PASSWORD;
  if (!expected) return json({ error: "server not configured" }, { status: 500 });
  if ((request.headers.get("x-zajil-password") ?? "") !== expected) {
    return json({ error: "unauthorized" }, { status: 401 });
  }
  let body: { enabled?: boolean };
  try {
    body = await request.json();
  } catch {
    return json({ error: "invalid json" }, { status: 400 });
  }
  await env.ZAJIL_KV.put(AUTO_KEY, body.enabled ? "1" : "0");
  return json({ enabled: !!body.enabled });
}

async function autoUpdateFromChannel(env: Env) {
  if (!(await isAutoEnabled(env))) return;
  const res = await fetch("https://t.me/s/sudan_xe", {
    headers: { "user-agent": "Mozilla/5.0 (compatible; ZajilBot/1.0)" },
  });
  if (!res.ok) return;
  const html = await res.text();
  const matches = [...html.matchAll(/الدولار:\s*شراء\s*([\d,]+)\s*\|\s*بيع\s*([\d,]+)/g)];
  if (matches.length === 0) return;
  const last = matches[matches.length - 1];
  const buy = Number(last[1].replace(/,/g, ""));
  const sell = Number(last[2].replace(/,/g, ""));
  // sanity: plausible range, sell above buy, spread not absurd
  if (!Number.isFinite(buy) || !Number.isFinite(sell)) return;
  if (buy < 5000 || sell > 30000 || sell <= buy || sell - buy > 2000) return;

  const existing =
    (await env.ZAJIL_KV.get<Stored>(KEY, "json")) ?? { current: null, previous: null };
  if (!existing.current) return;
  const curSell = existing.current.bkUsdSell ?? existing.current.bkUsd;
  const curBuy = existing.current.bkUsdBuy;
  if (curSell === sell && curBuy === buy) return;

  const nextSnapshot: Snapshot = {
    ...existing.current,
    bkUsd: sell,
    bkUsdSell: sell,
    bkUsdBuy: buy,
    updatedAt: Date.now(),
  };
  await env.ZAJIL_KV.put(
    KEY,
    JSON.stringify({ current: nextSnapshot, previous: existing.current }),
  );
  await notifyPriceChange(env, curSell, sell);
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === "/api/auto") {
      return handleAuto(request, env);
    }
    if (url.pathname === "/api/push/subscribe" && request.method === "POST") {
      return handlePushSubscribe(request, env);
    }
    if (url.pathname === "/api/snapshot") {
      if (request.method === "GET") return handleGet(env);
      if (request.method === "POST") return handlePost(request, env);
      return new Response("method not allowed", { status: 405 });
    }
    return env.ASSETS.fetch(request);
  },
  async scheduled(_event: ScheduledEvent, env: Env): Promise<void> {
    await autoUpdateFromChannel(env);
  },
} satisfies ExportedHandler<Env>;
