import type { StorageAdapter } from "./types";
import { indexedDbAdapter } from "./indexeddb";
import { cloudflareAdapter } from "./cloudflare";

const mode = process.env.NEXT_PUBLIC_STORAGE;

export const storage: StorageAdapter =
  mode === "cloudflare" ? cloudflareAdapter : indexedDbAdapter;

export type { StorageAdapter, LoadResult } from "./types";
export { AuthError } from "./types";
