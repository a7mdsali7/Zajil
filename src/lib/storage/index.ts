import type { StorageAdapter } from "./types";
import { indexedDbAdapter } from "./indexeddb";
import { cloudflareAdapter } from "./cloudflare";

// Default safely: production builds always use Cloudflare unless
// explicitly set otherwise, so removing .env.production from Git can
// never make the live site fall back to local-only storage. Local
// development defaults to IndexedDB.
const mode =
  process.env.NEXT_PUBLIC_STORAGE ??
  (process.env.NODE_ENV === "production" ? "cloudflare" : "indexeddb");

export const storage: StorageAdapter =
  mode === "cloudflare" ? cloudflareAdapter : indexedDbAdapter;

export type { StorageAdapter, LoadResult, SaveOptions } from "./types";
export { AuthError, RateLimitError } from "./types";
