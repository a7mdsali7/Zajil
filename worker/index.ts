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

// ---- Security: admin auth rate limit + constant-time compare ----
// Correct password is checked first and never blocked by other people's
// failures (shared IPs are common on Sudanese networks). Only wrong
// attempts count: 5 failures / IP / 10 minutes, then 429 for further
// wrong attempts until the window expires.
const ADMIN_MAX_FAILURES = 5;
const ADMIN_WINDOW_MS = 10 * 60 * 1000;

function clientIp(request: Request): string {
  return (
    request.headers.get("cf-connecting-ip") ??
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "unknown"
  );
}

async function ipHash(request: Request): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(clientIp(request)),
  );
  return b64url(digest);
}

async function constantTimeEqual(a: string, b: string): Promise<boolean> {
  const enc = new TextEncoder();
  const [ha, hb] = await Promise.all([
    crypto.subtle.digest("SHA-256", enc.encode(a)),
    crypto.subtle.digest("SHA-256", enc.encode(b)),
  ]);
  const va = new Uint8Array(ha);
  const vb = new Uint8Array(hb);
  let diff = 0;
  for (let i = 0; i < va.length; i++) diff |= va[i] ^ vb[i];
  return diff === 0;
}

type FailRecord = { count: number; windowStart: number };

// Returns null when authorized, or an error Response to return as-is.
async function requireAdmin(request: Request, env: Env): Promise<Response | null> {
  const expected = env.ZAJIL_ADMIN_PASSWORD;
  if (!expected) return json({ error: "server not configured" }, { status: 500 });
  const given = request.headers.get("x-zajil-password") ?? "";
  const key = `ratelimit:admin:${await ipHash(request)}`;
  if (await constantTimeEqual(given, expected)) {
    await env.ZAJIL_KV.delete(key).catch(() => {});
    return null;
  }
  const now = Date.now();
  const rec = await env.ZAJIL_KV.get<FailRecord>(key, "json");
  if (rec && now - rec.windowStart < ADMIN_WINDOW_MS && rec.count >= ADMIN_MAX_FAILURES) {
    const retryAfter = Math.ceil((rec.windowStart + ADMIN_WINDOW_MS - now) / 1000);
    return json(
      { error: "too_many_attempts", retryAfter },
      { status: 429, headers: { "retry-after": String(retryAfter) } },
    );
  }
  const next: FailRecord =
    rec && now - rec.windowStart < ADMIN_WINDOW_MS
      ? { count: rec.count + 1, windowStart: rec.windowStart }
      : { count: 1, windowStart: now };
  await env.ZAJIL_KV.put(key, JSON.stringify(next), {
    expirationTtl: Math.ceil(ADMIN_WINDOW_MS / 1000),
  });
  return json({ error: "unauthorized" }, { status: 401 });
}

// Light fixed-window rate limit for public endpoints (visit/cross).
// Generous limits: normal users never hit them; floods get 429.
async function rateLimited(
  request: Request,
  env: Env,
  bucket: string,
  limit: number,
  windowMs: number,
): Promise<Response | null> {
  const key = `ratelimit:${bucket}:${await ipHash(request)}`;
  const now = Date.now();
  const rec = await env.ZAJIL_KV.get<FailRecord>(key, "json");
  if (rec && now - rec.windowStart < windowMs) {
    if (rec.count >= limit) {
      const retryAfter = Math.ceil((rec.windowStart + windowMs - now) / 1000);
      return json(
        { error: "too_many_requests", retryAfter },
        { status: 429, headers: { "retry-after": String(retryAfter) } },
      );
    }
    await env.ZAJIL_KV.put(
      key,
      JSON.stringify({ count: rec.count + 1, windowStart: rec.windowStart }),
      { expirationTtl: Math.max(60, Math.ceil(windowMs / 1000)) },
    );
  } else {
    await env.ZAJIL_KV.put(key, JSON.stringify({ count: 1, windowStart: now }), {
      expirationTtl: Math.max(60, Math.ceil(windowMs / 1000)),
    });
  }
  return null;
}

function isValidCurrency(x: unknown): x is Currency {
  if (!x || typeof x !== "object") return false;
  const c = x as Partial<Currency>;
  if (typeof c.code !== "string" || c.code.length === 0 || c.code.length > 8) return false;
  if (typeof c.name !== "string" || c.name.length === 0) return false;
  if (typeof c.nameAr !== "string" || c.nameAr.length === 0) return false;
  if (typeof c.flag !== "string" || c.flag.length === 0) return false;
  if (typeof c.rateToUsd !== "number" || !Number.isFinite(c.rateToUsd) || c.rateToUsd <= 0) return false;
  return true;
}

function isValidSnapshot(x: unknown): x is Snapshot {
  if (!x || typeof x !== "object") return false;
  const s = x as Partial<Snapshot>;
  if (typeof s.bkUsd !== "number" || !Number.isFinite(s.bkUsd) || s.bkUsd <= 0) return false;
  if (s.bkUsdBuy !== undefined && (typeof s.bkUsdBuy !== "number" || !Number.isFinite(s.bkUsdBuy) || s.bkUsdBuy <= 0)) return false;
  if (s.bkUsdSell !== undefined && (typeof s.bkUsdSell !== "number" || !Number.isFinite(s.bkUsdSell) || s.bkUsdSell <= 0)) return false;
  if (typeof s.updatedAt !== "number" || !Number.isFinite(s.updatedAt)) return false;
  // A sell price at or below buy is always a data-entry error, never a
  // real parallel-market quote; reject it instead of publishing it.
  if (s.bkUsdBuy !== undefined && s.bkUsdSell !== undefined && s.bkUsdSell <= s.bkUsdBuy) return false;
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
  keys?: { p256dh?: string; auth?: string };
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
  let body: {
    subscription?: { endpoint?: string; keys?: { p256dh?: string; auth?: string } };
    prefs?: { up?: boolean; down?: boolean };
  };
  try {
    body = await request.json();
  } catch {
    return json({ error: "invalid json" }, { status: 400 });
  }
  const endpoint = body.subscription?.endpoint;
  if (!endpoint || typeof endpoint !== "string" || !endpoint.startsWith("https://")) {
    return json({ error: "invalid subscription" }, { status: 400 });
  }
  // Only known Web Push services may be registered, so this server can
  // never be made to POST to arbitrary third-party URLs on price change.
  // (Removal below stays allowed for any old endpoint.)
  const PUSH_HOSTS = [
    "fcm.googleapis.com",
    "updates.push.services.mozilla.com",
    "web.push.apple.com",
  ];
  const PUSH_SUFFIXES = [".push.services.mozilla.com", ".notify.windows.com", ".wns.windows.com"];
  let pushHost = "";
  try {
    pushHost = new URL(endpoint).hostname.toLowerCase();
  } catch {
    return json({ error: "invalid subscription" }, { status: 400 });
  }
  const pushAllowed =
    PUSH_HOSTS.includes(pushHost) || PUSH_SUFFIXES.some((sfx) => pushHost.endsWith(sfx));
  // Single on/off switch: enabled covers both increase and decrease.
  // Stored shape stays {up, down} for compatibility with older clients.
  const enabled = !!body.prefs?.up || !!body.prefs?.down;
  const prefs = { up: enabled, down: enabled };
  const key = await subKey(endpoint);
  if (!prefs.up && !prefs.down) {
    await env.ZAJIL_KV.delete(key);
    return json({ ok: true, removed: true });
  }
  if (!pushAllowed) {
    return json({ error: "push endpoint not allowed" }, { status: 400 });
  }
  const keys = body.subscription?.keys;
  const sub: PushSub = {
    endpoint,
    prefs,
    ...(keys?.p256dh && keys?.auth ? { keys: { p256dh: keys.p256dh, auth: keys.auth } } : {}),
  };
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
      // One switch for all price alerts: any stored subscription (even a
      // legacy one-direction pref) receives both increases and decreases.
      if (!sub.prefs.up && !sub.prefs.down) return;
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

// ---- One-time announcement broadcast (approved by AHMED 2026-12-28) ----
// Pushes are payload-less; the updated service worker fetches /api/announce
// and shows this text once per device. Sent to every subscriber regardless
// of increase/decrease preference. The KV marker is written before sending
// so the broadcast can never repeat.
const ANNOUNCEMENT = {
  id: "2026-12-28-update",
  title: "زاجل اتحدث ✨",
  body: "نسخة أخف وأسرع، وتحديث الأسعار بقى كل دقيقة من قناة الموازي. افتح التطبيق واضغط تحديث الآن",
};
const ANNOUNCE_SENT_KEY = `announce:sent:${ANNOUNCEMENT.id}`;
const ANNOUNCE_RESULT_KEY = `announce:result:${ANNOUNCEMENT.id}`;

async function broadcastAnnouncement(env: Env) {
  if (!env.ZAJIL_VAPID_PRIVATE_JWK) return null;
  if (await env.ZAJIL_KV.get(ANNOUNCE_SENT_KEY)) {
    return env.ZAJIL_KV.get(ANNOUNCE_RESULT_KEY, "json");
  }
  await env.ZAJIL_KV.put(ANNOUNCE_SENT_KEY, new Date().toISOString());
  let sent = 0;
  let failed = 0;
  let pruned = 0;
  let cursor: string | undefined;
  do {
    const list = await env.ZAJIL_KV.list({ prefix: "pushsub:", cursor });
    cursor = list.list_complete ? undefined : list.cursor;
    await Promise.all(
      list.keys.map(async ({ name }) => {
        const sub = await env.ZAJIL_KV.get<PushSub>(name, "json");
        if (!sub?.endpoint) {
          failed += 1;
          return;
        }
        const auth = await vapidAuthHeader(env, sub.endpoint);
        if (!auth) {
          failed += 1;
          return;
        }
        try {
          const res = await fetch(sub.endpoint, {
            method: "POST",
            headers: { Authorization: auth, TTL: "86400", Urgency: "high" },
          });
          if (res.status === 404 || res.status === 410) {
            await env.ZAJIL_KV.delete(name);
            pruned += 1;
          } else if (res.ok) {
            sent += 1;
          } else {
            failed += 1;
          }
        } catch {
          failed += 1;
        }
      }),
    );
  } while (cursor);
  const result = { id: ANNOUNCEMENT.id, sent, failed, pruned, at: new Date().toISOString() };
  await env.ZAJIL_KV.put(ANNOUNCE_RESULT_KEY, JSON.stringify(result));
  return result;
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
  const denied = await requireAdmin(request, env);
  if (denied) return denied;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: "invalid json" }, { status: 400 });
  }

  if (!isValidSnapshot(body)) return json({ error: "invalid snapshot" }, { status: 400 });

  // Manual-price sanity, same bounds as the auto-update path, enforced
  // on the server so a typo (or stolen password) cannot publish an
  // absurd price. A large jump vs the displayed price additionally
  // needs the admin's explicit confirmation header.
  const newBuy = body.bkUsdBuy;
  const newSell = body.bkUsdSell ?? body.bkUsd;
  if (
    (newBuy !== undefined && newBuy < 5000) ||
    newSell > 30000 ||
    (newBuy !== undefined && newSell - newBuy > 2000)
  ) {
    return json({ error: "price_out_of_range" }, { status: 400 });
  }
  const existingBefore =
    (await env.ZAJIL_KV.get<Stored>(KEY, "json")) ?? { current: null, previous: null };
  if (existingBefore.current && request.headers.get("x-zajil-confirm-jump") !== "1") {
    const curSell = existingBefore.current.bkUsdSell ?? existingBefore.current.bkUsd;
    const curBuy = existingBefore.current.bkUsdBuy;
    const sellJump = curSell > 0 ? Math.abs(newSell - curSell) / curSell : 0;
    const buyJump =
      newBuy !== undefined && curBuy !== undefined && curBuy > 0
        ? Math.abs(newBuy - curBuy) / curBuy
        : 0;
    if (sellJump >= 0.05 || buyJump >= 0.05) {
      return json({ error: "jump_confirmation_required" }, { status: 409 });
    }
  }

  // Cross rates are fully automatic: when enabled, overwrite rateToUsd for
  // every currency code the global table supports — including currencies
  // just added in admin — so no manual rate entry is ever needed. If the
  // API is down, keep the submitted values.
  // The displayed "last updated" must be server time, not the admin
  // device clock (a wrong phone clock would misdate the price).
  body.updatedAt = Date.now();

  if (await isCrossEnabled(env)) {
    const fetched = await fetchCrossRates();
    if (fetched) {
      body.currencies = body.currencies.map((c) => {
        if (c.code === "USD") return { ...c, rateToUsd: 1 };
        const units = fetched.rates[c.code];
        if (typeof units !== "number" || !Number.isFinite(units) || units <= 0) return c;
        return { ...c, rateToUsd: 1 / units };
      });
      const now = Date.now();
      await env.ZAJIL_KV.put(
        CROSS_META_KEY,
        JSON.stringify({ lastAttemptAt: now, lastSuccessAt: now, source: fetched.source, lastOutcome: "success" }),
      );
    } else {
      const meta = (await env.ZAJIL_KV.get<CrossMeta>(CROSS_META_KEY, "json")) ?? {};
      await env.ZAJIL_KV.put(
        CROSS_META_KEY,
        JSON.stringify({ ...meta, lastAttemptAt: Date.now(), lastOutcome: "failed" }),
      );
    }
  }

  const existing = existingBefore;
  const next: Stored = { current: body, previous: existing.current };
  await env.ZAJIL_KV.put(KEY, JSON.stringify(next));
  await recordHistoryPoint(env, body.bkUsdBuy, body.bkUsdSell ?? body.bkUsd).catch(() => {});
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

type AutoStatus = {
  at: number;
  outcome: "updated" | "unchanged" | "no_price_found" | "fetch_failed" | "rejected_sanity" | "no_snapshot";
  buy?: number;
  sell?: number;
};
const AUTO_STATUS_KEY = "auto:status";

async function handleAuto(request: Request, env: Env) {
  if (request.method === "GET") {
    const status = await env.ZAJIL_KV.get<AutoStatus>(AUTO_STATUS_KEY, "json");
    return json({
      enabled: await isAutoEnabled(env),
      lastCheckAt: status?.at ?? null,
      lastOutcome: status?.outcome ?? null,
      lastBuy: status?.buy ?? null,
      lastSell: status?.sell ?? null,
    });
  }
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  let body: { enabled?: boolean };
  try {
    body = await request.json();
  } catch {
    return json({ error: "invalid json" }, { status: 400 });
  }
  await env.ZAJIL_KV.put(AUTO_KEY, body.enabled ? "1" : "0");
  const status = await env.ZAJIL_KV.get<AutoStatus>(AUTO_STATUS_KEY, "json");
  return json({
    enabled: !!body.enabled,
    lastCheckAt: status?.at ?? null,
    lastOutcome: status?.outcome ?? null,
    lastBuy: status?.buy ?? null,
    lastSell: status?.sell ?? null,
  });
}

const AUTO_LASTCHECK_KEY = "auto:lastcheck"; // legacy guard key, pre-status

async function autoUpdateFromChannel(env: Env) {
  if (!(await isAutoEnabled(env))) return;
  // Cron runs every minute in-window; guard against overlapping runs.
  const now = Date.now();
  const prevStatus = await env.ZAJIL_KV.get<AutoStatus>(AUTO_STATUS_KEY, "json");
  const lastCheck = prevStatus?.at ?? Number((await env.ZAJIL_KV.get(AUTO_LASTCHECK_KEY)) ?? 0);
  if (now - lastCheck < 50_000) return;
  const record = (outcome: AutoStatus["outcome"], buy?: number, sell?: number) =>
    env.ZAJIL_KV.put(
      AUTO_STATUS_KEY,
      JSON.stringify({ at: now, outcome, ...(buy != null ? { buy } : {}), ...(sell != null ? { sell } : {}) }),
    );
  let html: string;
  try {
    const res = await fetch("https://t.me/s/sudan_xe", {
      headers: { "user-agent": "Mozilla/5.0 (compatible; ZajilBot/1.0)" },
    });
    if (!res.ok) {
      await record("fetch_failed");
      return;
    }
    html = await res.text();
  } catch {
    await record("fetch_failed");
    return;
  }
  const matches = [...html.matchAll(/الدولار:\s*شراء\s*([\d,]+)\s*\|\s*بيع\s*([\d,]+)/g)];
  if (matches.length === 0) {
    await record("no_price_found");
    return;
  }
  const last = matches[matches.length - 1];
  const buy = Number(last[1].replace(/,/g, ""));
  const sell = Number(last[2].replace(/,/g, ""));
  // sanity: plausible range, sell above buy, spread not absurd
  if (!Number.isFinite(buy) || !Number.isFinite(sell) || buy < 5000 || sell > 30000 || sell <= buy || sell - buy > 2000) {
    await record("rejected_sanity", Number.isFinite(buy) ? buy : undefined, Number.isFinite(sell) ? sell : undefined);
    return;
  }

  const existing =
    (await env.ZAJIL_KV.get<Stored>(KEY, "json")) ?? { current: null, previous: null };
  if (!existing.current) {
    await record("no_snapshot", buy, sell);
    return;
  }
  const curSell = existing.current.bkUsdSell ?? existing.current.bkUsd;
  const curBuy = existing.current.bkUsdBuy;
  if (curSell === sell && curBuy === buy) {
    await record("unchanged", buy, sell);
    return;
  }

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
  await recordHistoryPoint(env, buy, sell).catch(() => {});
  await record("updated", buy, sell);
  await notifyPriceChange(env, curSell, sell);
}


// ---- Auto cross-rates (global USD rates; rateToUsd = 1 / units-per-USD) ----
// Primary: open.er-api.com (free, no key, covers all app currencies incl.
// SAR/AED/QAR/KWD/EGP). Fallback: frankfurter.dev (ECB; partial coverage —
// currencies it lacks keep their last known rate). Cross-rate-only changes
// never trigger push notifications; only USD parallel-price changes do.
// This toggle is independent of the Al-Mowazi USD freeze switch.
const CROSS_KEY = "cross:enabled";
const CROSS_META_KEY = "cross:meta";
const CROSS_SUCCESS_THROTTLE_MS = 2 * 3600 * 1000; // refresh at most every 2h
const CROSS_ATTEMPT_THROTTLE_MS = 30 * 60 * 1000; // retry failures at most every 30m
const CROSS_MAX_JUMP = 0.3; // reject >30% move vs previous rate for a currency

type CrossMeta = { lastSuccessAt?: number; lastAttemptAt?: number; source?: string; lastOutcome?: "success" | "failed" };

async function isCrossEnabled(env: Env): Promise<boolean> {
  const v = await env.ZAJIL_KV.get(CROSS_KEY);
  return v !== "0"; // default ON
}

async function handleCross(request: Request, env: Env) {
  const meta = (await env.ZAJIL_KV.get<CrossMeta>(CROSS_META_KEY, "json")) ?? {};
  if (request.method === "GET") {
    const limited = await rateLimited(request, env, "cross", 60, 60_000);
    if (limited) return limited;
    const code = new URL(request.url).searchParams.get("code")?.trim().toUpperCase();
    if (code) {
      if (!/^[A-Z]{3}$/.test(code)) {
        return json({ code, supported: false, error: "invalid_code" }, { status: 400 });
      }
      // Validate a (possibly new) currency code against the full global
      // table so any supported ISO code can be added and auto-priced.
      const fetched = await fetchCrossRates();
      if (!fetched) return json({ code, supported: null, error: "rates unavailable" }, { status: 502 });
      const units = code === "USD" ? 1 : fetched.rates[code];
      if (typeof units !== "number" || !Number.isFinite(units) || units <= 0) {
        return json({ code, supported: false, source: fetched.source });
      }
      return json({
        code,
        supported: true,
        unitsPerUsd: units,
        rateToUsd: 1 / units,
        source: fetched.source,
      });
    }
    return json({
      enabled: await isCrossEnabled(env),
      lastUpdatedAt: meta.lastSuccessAt ?? null,
      lastSuccessAt: meta.lastSuccessAt ?? null,
      lastAttemptAt: meta.lastAttemptAt ?? null,
      lastOutcome: meta.lastOutcome ?? null,
      source: meta.source ?? null,
    });
  }
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  let body: { enabled?: boolean };
  try {
    body = await request.json();
  } catch {
    return json({ error: "invalid json" }, { status: 400 });
  }
  await env.ZAJIL_KV.put(CROSS_KEY, body.enabled ? "1" : "0");
  if (body.enabled) {
    // turning it on refreshes immediately, bypassing throttles
    await updateCrossRates(env, true);
    const m2 = (await env.ZAJIL_KV.get<CrossMeta>(CROSS_META_KEY, "json")) ?? {};
    return json({
      enabled: true,
      lastUpdatedAt: m2.lastSuccessAt ?? null,
      lastSuccessAt: m2.lastSuccessAt ?? null,
      lastAttemptAt: m2.lastAttemptAt ?? null,
      lastOutcome: m2.lastOutcome ?? null,
      source: m2.source ?? null,
    });
  }
  return json({
    enabled: false,
    lastUpdatedAt: meta.lastSuccessAt ?? null,
    lastSuccessAt: meta.lastSuccessAt ?? null,
    lastAttemptAt: meta.lastAttemptAt ?? null,
    lastOutcome: meta.lastOutcome ?? null,
    source: meta.source ?? null,
  });
}

async function fetchCrossRates(): Promise<{ rates: Record<string, number>; source: string } | null> {
  try {
    const res = await fetch("https://open.er-api.com/v6/latest/USD", {
      headers: { "user-agent": "Mozilla/5.0 (compatible; ZajilBot/1.0)" },
    });
    if (res.ok) {
      const data = (await res.json()) as { result?: string; rates?: Record<string, number> };
      if (data.result === "success" && data.rates && typeof data.rates.EGP === "number") {
        return { rates: data.rates, source: "open.er-api.com" };
      }
    }
  } catch {}
  try {
    const res = await fetch("https://api.frankfurter.dev/v1/latest?base=USD", {
      headers: { "user-agent": "Mozilla/5.0 (compatible; ZajilBot/1.0)" },
    });
    if (res.ok) {
      const data = (await res.json()) as { rates?: Record<string, number> };
      if (data.rates && typeof data.rates.EUR === "number") {
        return { rates: { USD: 1, ...data.rates }, source: "frankfurter.dev" };
      }
    }
  } catch {}
  return null;
}

async function updateCrossRates(env: Env, force = false): Promise<void> {
  if (!(await isCrossEnabled(env))) return;
  const now = Date.now();
  const meta = (await env.ZAJIL_KV.get<CrossMeta>(CROSS_META_KEY, "json")) ?? {};
  if (!force) {
    if (meta.lastSuccessAt && now - meta.lastSuccessAt < CROSS_SUCCESS_THROTTLE_MS) return;
    if (meta.lastAttemptAt && now - meta.lastAttemptAt < CROSS_ATTEMPT_THROTTLE_MS) return;
  }
  await env.ZAJIL_KV.put(
    CROSS_META_KEY,
    JSON.stringify({ ...meta, lastAttemptAt: now }),
  );
  const fetched = await fetchCrossRates();
  if (!fetched) {
    // API down: keep last known rates, snapshot untouched — but record the
    // failure so admin can tell "stale because failing" from "not due yet".
    await env.ZAJIL_KV.put(
      CROSS_META_KEY,
      JSON.stringify({ ...meta, lastAttemptAt: now, lastOutcome: "failed" }),
    );
    return;
  }

  const existing =
    (await env.ZAJIL_KV.get<Stored>(KEY, "json")) ?? { current: null, previous: null };
  if (!existing.current) return;

  let changed = false;
  const currencies = existing.current.currencies.map((c) => {
    if (c.code === "USD") return c;
    const units = fetched.rates[c.code];
    if (typeof units !== "number" || !Number.isFinite(units) || units <= 0) return c;
    const next = 1 / units;
    if (!Number.isFinite(next) || next <= 0) return c;
    // sanity: reject absurd jumps vs previous; keep previous for that currency
    if (c.rateToUsd > 0 && Math.abs(next - c.rateToUsd) / c.rateToUsd > CROSS_MAX_JUMP) return c;
    if (c.rateToUsd > 0 && Math.abs(next - c.rateToUsd) / c.rateToUsd < 0.0001) return c;
    changed = true;
    return { ...c, rateToUsd: next };
  });

  if (changed) {
    // Keep previous snapshot and USD updatedAt untouched: this is not a
    // USD price change, so no push and no "price updated" timestamp move.
    await env.ZAJIL_KV.put(
      KEY,
      JSON.stringify({
        current: { ...existing.current, currencies },
        previous: existing.previous,
      }),
    );
  }
  await env.ZAJIL_KV.put(
    CROSS_META_KEY,
    JSON.stringify({ lastAttemptAt: now, lastSuccessAt: now, source: fetched.source, lastOutcome: "success" }),
  );
}

// ---- USD price history (daily buy/sell for the «حركة الدولار» chart) ----
// Seeded from AHMED's «رحلة زمنية» year reports (Zajil Facebook: 2026 report
// 19 Dec 2026, plus his 2025 report; buy|sell on the 1st & 15th of each
// month) plus known late-Dec daily points. Aug 2025 figures were single
// approximate values (sell only, buy unknown); 2025-10-15 was a range, so
// midpoints are used. Seeding is idempotent: only missing dates are added,
// recorded live points are never overwritten by seed data. Every USD price
// update (auto from @sudan_xe or manual admin save) upserts today's point.
const HISTORY_KEY = "history:usd";

type HistoryPoint = { d: string; buy?: number; sell: number; src: "seed" | "live" };

// [date, buy|null, sell]
const HISTORY_SEED: Array<[string, number | null, number]> = [
  ["2025-01-01", 2550, 2590], ["2025-01-15", 2650, 2681],
  ["2025-02-01", 2660, 2690], ["2025-02-15", 2660, 2690],
  ["2025-03-01", 2660, 2690], ["2025-03-15", 2660, 2690],
  ["2025-04-01", 2679, 2700], ["2025-04-15", 2679, 2700],
  ["2025-05-01", 2679, 2700], ["2025-05-15", 2730, 2780],
  ["2025-06-01", 2740, 2790], ["2025-06-15", 2730, 2750],
  ["2025-07-01", 2753, 2770], ["2025-07-15", 2831, 2850],
  ["2025-08-01", null, 3100], ["2025-08-15", null, 3200],
  ["2025-09-01", 3450, 3500], ["2025-09-15", 3500, 3580],
  ["2025-10-01", 3550, 3613], ["2025-10-15", 3580, 3625],
  ["2025-11-01", 3650, 3700], ["2025-11-15", 3700, 3800],
  ["2025-12-01", 3600, 3700], ["2025-12-15", 3665, 3750],
  ["2026-01-01", 3665, 3750], ["2026-01-15", 3665, 3750],
  ["2026-02-01", 3665, 3750], ["2026-02-15", 3665, 3750],
  ["2026-03-01", 3660, 3700], ["2026-03-15", 3660, 3700],
  ["2026-04-01", 3600, 3650], ["2026-04-15", 4000, 4200],
  ["2026-05-01", 4150, 4250], ["2026-05-15", 4200, 4300],
  ["2026-06-01", 4200, 4300], ["2026-06-15", 4500, 4700],
  ["2026-07-01", 5200, 6000], ["2026-07-15", 5500, 5700],
  ["2026-08-01", 5700, 5900], ["2026-08-15", 5960, 6100],
  ["2026-09-01", 6550, 6650], ["2026-09-15", 7110, 7530],
  ["2026-10-01", 8100, 8203], ["2026-10-15", 8450, 8970],
  ["2026-11-01", 10300, 10500], ["2026-11-15", 10616, 11211],
  ["2026-12-01", 11735, 12265], ["2026-12-15", 12380, 13150],
  ["2026-12-21", 12500, 13050], ["2026-12-23", 12785, 13360],
  ["2026-12-24", 12785, 13360], ["2026-12-26", 12605, 13175],
  ["2026-12-27", 12540, 13120],
];

async function loadHistory(env: Env): Promise<HistoryPoint[]> {
  const stored = await env.ZAJIL_KV.get<{ points?: HistoryPoint[] }>(HISTORY_KEY, "json");
  const points = Array.isArray(stored?.points) ? stored.points : [];
  const have = new Set(points.map((p) => p.d));
  let changed = false;
  for (const [d, buy, sell] of HISTORY_SEED) {
    if (!have.has(d)) {
      points.push({ d, ...(buy != null ? { buy } : {}), sell, src: "seed" });
      changed = true;
    }
  }
  points.sort((a, b) => a.d.localeCompare(b.d));
  if (changed) {
    await env.ZAJIL_KV.put(HISTORY_KEY, JSON.stringify({ points }));
  }
  return points;
}

async function recordHistoryPoint(env: Env, buy: number | undefined, sell: number) {
  if (!Number.isFinite(sell) || sell <= 0) return;
  const points = await loadHistory(env);
  const today = khartoumDay();
  const point: HistoryPoint = {
    d: today,
    ...(buy != null && Number.isFinite(buy) && buy > 0 ? { buy } : {}),
    sell,
    src: "live",
  };
  const idx = points.findIndex((p) => p.d === today);
  if (idx >= 0) points[idx] = point;
  else points.push(point);
  points.sort((a, b) => a.d.localeCompare(b.d));
  await env.ZAJIL_KV.put(HISTORY_KEY, JSON.stringify({ points }));
}

async function handleHistory(env: Env) {
  const points = await loadHistory(env);
  const stored =
    (await env.ZAJIL_KV.get<Stored>(KEY, "json")) ?? { current: null, previous: null };
  const cur = stored.current;
  return json(
    {
      points,
      current: cur
        ? { buy: cur.bkUsdBuy ?? null, sell: cur.bkUsdSell ?? cur.bkUsd, updatedAt: cur.updatedAt }
        : null,
    },
    { headers: { "cache-control": "public, max-age=60, stale-while-revalidate=3600" } },
  );
}

// ---- Visitor stats (self-hosted, aggregate only; no IPs stored) ----
type DayStats = {
  visits: number;
  uniques: number;
  countries: Record<string, number>;
  paths: Record<string, number>;
};

function khartoumDay(offsetDays = 0): string {
  const d = new Date(Date.now() + offsetDays * 86400000);
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Khartoum",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}

async function handleVisit(request: Request, env: Env) {
  const limited = await rateLimited(request, env, "visit", 60, 60_000);
  if (limited) return limited;
  const ua = request.headers.get("user-agent") ?? "";
  if (/bot|crawler|spider|preview|headless/i.test(ua)) return json({ ok: true });
  // Detailed page buckets from 2026-12-30. Legacy rows used "/" for
  // every non-calculator page and "/calculator" for the calculator;
  // the admin UI labels that legacy remainder honestly instead of
  // pretending the old split was detailed.
  let path = "home";
  try {
    const body = (await request.json()) as { path?: string };
    const raw = body.path ?? "/";
    if (raw === "/") path = "home";
    else if (raw.startsWith("/calculator")) path = "calculator";
    else if (raw.startsWith("/chart")) path = "chart";
    else if (["/about", "/terms", "/privacy", "/contact"].some((x) => raw.startsWith(x)))
      path = "info";
    else path = "other";
  } catch {}
  const day = khartoumDay();
  const ip = request.headers.get("cf-connecting-ip") ?? "unknown";
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(`${day}|${ip}|${ua}`),
  );
  const seenKey = `stats:seen:${day}:${b64url(digest)}`;
  const seen = await env.ZAJIL_KV.get(seenKey);
  if (!seen) {
    await env.ZAJIL_KV.put(seenKey, "1", { expirationTtl: 2 * 86400 });
  }
  const key = `stats:day:${day}`;
  const cur =
    (await env.ZAJIL_KV.get<DayStats>(key, "json")) ??
    { visits: 0, uniques: 0, countries: {}, paths: {} };
  cur.visits += 1;
  if (!seen) cur.uniques += 1;
  const country =
    (request as Request & { cf?: { country?: string } }).cf?.country ?? "??";
  cur.countries[country] = (cur.countries[country] ?? 0) + 1;
  cur.paths[path] = (cur.paths[path] ?? 0) + 1;
  await env.ZAJIL_KV.put(key, JSON.stringify(cur));
  return json({ ok: true });
}

async function handleStats(request: Request, env: Env) {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  const days: Array<{ day: string } & DayStats> = [];
  for (let i = 29; i >= 0; i--) {
    const day = khartoumDay(-i);
    const d = await env.ZAJIL_KV.get<DayStats>(`stats:day:${day}`, "json");
    days.push({
      day,
      visits: d?.visits ?? 0,
      uniques: d?.uniques ?? 0,
      countries: d?.countries ?? {},
      paths: d?.paths ?? {},
    });
  }
  // KV list() returns at most 1000 keys per call; page through so the
  // subscriber count stays exact past 1000 instead of silently capping.
  let pushSubscribers = 0;
  let cursor: string | undefined;
  do {
    const page = await env.ZAJIL_KV.list({ prefix: "pushsub:", cursor });
    pushSubscribers += page.keys.length;
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);
  // Counting start: lock the earliest day with data the first time
  // this runs (the 30-day window still contains the real start,
  // 2026-12-26), so "last 7 = last 30" can be explained honestly
  // instead of looking like a bug.
  let countingSince = await env.ZAJIL_KV.get("stats:since");
  if (!countingSince) {
    countingSince = days.find((d) => d.visits > 0)?.day ?? khartoumDay();
    await env.ZAJIL_KV.put("stats:since", countingSince);
  }
  const aggregate = (slice: typeof days) => {
    const visits = slice.reduce((a, d) => a + d.visits, 0);
    const uniques = slice.reduce((a, d) => a + d.uniques, 0);
    const countries: Record<string, number> = {};
    const paths: Record<string, number> = {};
    for (const d of slice) {
      for (const [c, n] of Object.entries(d.countries)) countries[c] = (countries[c] ?? 0) + n;
      for (const [c, n] of Object.entries(d.paths)) paths[c] = (paths[c] ?? 0) + n;
    }
    return {
      from: slice[0]?.day ?? null,
      to: slice[slice.length - 1]?.day ?? null,
      visits,
      uniques,
      visitsPerVisitor: uniques > 0 ? Math.round((visits / uniques) * 100) / 100 : null,
      countries: Object.entries(countries)
        .map(([code, n]) => ({ code, visits: n, pct: visits > 0 ? Math.round((n / visits) * 1000) / 10 : 0 }))
        .sort((a, b) => b.visits - a.visits),
      paths,
    };
  };
  const last7 = days.slice(-7);
  const bestDay = last7.reduce<(typeof days)[number] | null>(
    (best, d) => (best === null || d.uniques > best.uniques ? d : best),
    null,
  );
  return json({
    days,
    windows: {
      today: aggregate(days.slice(-1)),
      last7: aggregate(last7),
      last30: aggregate(days),
    },
    bestDay: bestDay ? { day: bestDay.day, uniques: bestDay.uniques, visits: bestDay.visits } : null,
    countingSince,
    pushSubscribers,
    // As-of moment for every number above; "today" is the current,
    // still-incomplete Khartoum day, and uniques are approximate
    // (daily hashed fingerprint, no IPs stored).
    generatedAt: Date.now(),
    today: khartoumDay(),
    timezone: "Africa/Khartoum",
  });
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === "/api/visit" && request.method === "POST") {
      return handleVisit(request, env);
    }
    if (url.pathname === "/api/stats" && request.method === "GET") {
      return handleStats(request, env);
    }
    if (url.pathname === "/api/auto") {
      return handleAuto(request, env);
    }
    if (url.pathname === "/api/cross") {
      return handleCross(request, env);
    }
    if (url.pathname === "/api/history" && request.method === "GET") {
      return handleHistory(env);
    }
    if (url.pathname === "/api/push/subscribe" && request.method === "POST") {
      return handlePushSubscribe(request, env);
    }
    if (url.pathname === "/api/announce/result" && request.method === "GET") {
      // Aggregate counts only (sent/failed/pruned); no subscriber data.
      const result = await env.ZAJIL_KV.get(ANNOUNCE_RESULT_KEY, "json");
      return json(result ?? { id: ANNOUNCEMENT.id, pending: true });
    }
    if (url.pathname === "/api/announce" && request.method === "GET") {
      return json(ANNOUNCEMENT, {
        headers: { "cache-control": "public, max-age=300" },
      });
    }
    if (url.pathname === "/api/admin/broadcast" && request.method === "POST") {
      const denied = await requireAdmin(request, env);
      if (denied) return denied;
      return json((await broadcastAnnouncement(env)) ?? { error: "push not configured" });
    }
    if (url.pathname === "/api/snapshot") {
      if (request.method === "GET") {
        ctx.waitUntil(updateCrossRates(env).catch(() => {}));
        // One-time approved announcement: first snapshot read after deploy
        // triggers it; the KV marker inside prevents any repeat.
        ctx.waitUntil(broadcastAnnouncement(env).catch(() => {}));
        return handleGet(env);
      }
      if (request.method === "POST") return handlePost(request, env);
      return new Response("method not allowed", { status: 405 });
    }
    // Fonts ship as base64 text (repo upload is text-only); decode on serve.
    if (url.pathname.startsWith("/fonts/") && url.pathname.endsWith(".woff2")) {
      const b64Res = await env.ASSETS.fetch(new Request(url.origin + url.pathname + ".b64"));
      if (b64Res.ok) {
        const b64 = (await b64Res.text()).trim();
        const bin = atob(b64);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        return new Response(bytes, {
          headers: {
            "content-type": "font/woff2",
            "cache-control": "public, max-age=31536000, immutable",
          },
        });
      }
    }
    const assetRes = await env.ASSETS.fetch(request);
    const path = url.pathname;
    if (
      path.startsWith("/fonts/") ||
      path.startsWith("/_next/static/") ||
      path.startsWith("/icon-") ||
      path === "/logo.svg"
    ) {
      const headers = new Headers(assetRes.headers);
      headers.set("cache-control", "public, max-age=31536000, immutable");
      return new Response(assetRes.body, { status: assetRes.status, headers });
    }
    return assetRes;
  },
  async scheduled(_event: ScheduledEvent, env: Env): Promise<void> {
    await autoUpdateFromChannel(env);
    await updateCrossRates(env).catch(() => {});
  },
} satisfies ExportedHandler<Env>;
