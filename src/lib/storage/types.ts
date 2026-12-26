import type { PriceSnapshot } from "../types";

export type LoadResult = {
  current: PriceSnapshot | null;
  previous: PriceSnapshot | null;
};

export interface StorageAdapter {
  readonly kind: "indexeddb" | "cloudflare";
  load(): Promise<LoadResult>;
  save(next: PriceSnapshot, password: string): Promise<PriceSnapshot>;
}

export class AuthError extends Error {
  constructor(message = "كلمة المرور غير صحيحة") {
    super(message);
    this.name = "AuthError";
  }
}
