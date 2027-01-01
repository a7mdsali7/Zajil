import type { PriceSnapshot } from "../types";

export type LoadResult = {
  current: PriceSnapshot | null;
  previous: PriceSnapshot | null;
};

export type SaveOptions = {
  // Admin explicitly confirmed a large price jump (>=5% vs displayed).
  confirmJump?: boolean;
};

export interface StorageAdapter {
  readonly kind: "indexeddb" | "cloudflare";
  load(): Promise<LoadResult>;
  save(next: PriceSnapshot, password: string, options?: SaveOptions): Promise<PriceSnapshot>;
}

export class AuthError extends Error {
  constructor(message = "كلمة المرور غير صحيحة") {
    super(message);
    this.name = "AuthError";
  }
}

export class RateLimitError extends Error {
  constructor(message = "محاولات كتيرة، استنى شوية وجرّب تاني") {
    super(message);
    this.name = "RateLimitError";
  }
}
