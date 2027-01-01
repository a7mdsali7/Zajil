import type { PriceSnapshot } from "../types";
import type { LoadResult, StorageAdapter } from "./types";
import { AuthError, RateLimitError } from "./types";
import { loadLocalSnapshot, mirrorToIdb } from "./idb-mirror";

const ENDPOINT = "/api/snapshot";

type ApiResponse = {
  current: PriceSnapshot | null;
  previous: PriceSnapshot | null;
};

export const cloudflareAdapter: StorageAdapter = {
  kind: "cloudflare",
  async load(): Promise<LoadResult> {
    // Always return IDB first (instant, works offline); caller may call load() again after fetch.
    const local = await loadLocalSnapshot();
    try {
      const res = await fetch(ENDPOINT, { cache: "no-store", signal: AbortSignal.timeout(4000) });
      if (!res.ok) return local;
      const data = (await res.json()) as ApiResponse;
      if (data.current) await mirrorToIdb(data.current);
      return data;
    } catch {
      return local;
    }
  },
  async save(next, password, options) {
    // Bounded wait: on a weak network an unbounded fetch hangs and the
    // admin cannot tell whether the save arrived. The caller re-reads
    // /api/snapshot after any failure to settle that question.
    const res = await fetch(ENDPOINT, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-zajil-password": password,
        ...(options?.confirmJump ? { "x-zajil-confirm-jump": "1" } : {}),
      },
      body: JSON.stringify(next),
      signal: AbortSignal.timeout(15000),
    });
    if (res.status === 401) throw new AuthError();
    if (res.status === 429) throw new RateLimitError();
    if (!res.ok) {
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      throw Object.assign(new Error(`save failed (${res.status})`), {
        status: res.status,
        code: data?.error,
      });
    }
    const data = (await res.json()) as { current: PriceSnapshot };
    await mirrorToIdb(data.current);
    return data.current;
  },
};
