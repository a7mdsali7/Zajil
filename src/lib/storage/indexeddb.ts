import { openDB, type IDBPDatabase } from "idb";
import type { PriceSnapshot } from "../types";
import type { LoadResult, StorageAdapter } from "./types";
import { AuthError } from "./types";

const DB_NAME = "zajil";
const STORE = "snapshots";
const DB_VERSION = 1;

// Dev-only password fallback. In prod, the Cloudflare Pages Function is the source of truth.
const DEV_PASSWORD = "ZAJIL2026";

let dbp: Promise<IDBPDatabase> | null = null;
function db() {
  if (!dbp) {
    dbp = openDB(DB_NAME, DB_VERSION, {
      upgrade(d) {
        if (!d.objectStoreNames.contains(STORE)) d.createObjectStore(STORE);
      },
    });
  }
  return dbp;
}

async function read(key: "current" | "previous"): Promise<PriceSnapshot | null> {
  const d = await db();
  const v = await d.get(STORE, key);
  return (v as PriceSnapshot | undefined) ?? null;
}

async function write(key: "current" | "previous", v: PriceSnapshot | null) {
  const d = await db();
  if (v === null) await d.delete(STORE, key);
  else await d.put(STORE, v, key);
}

export const indexedDbAdapter: StorageAdapter = {
  kind: "indexeddb",
  async load(): Promise<LoadResult> {
    const [current, previous] = await Promise.all([read("current"), read("previous")]);
    return { current, previous };
  },
  async save(next, password) {
    if (password !== DEV_PASSWORD) throw new AuthError();
    const prev = await read("current");
    if (prev) await write("previous", prev);
    await write("current", next);
    return next;
  },
};

// Helper used by the Cloudflare adapter to keep a local mirror for offline use.
export async function mirrorToIdb(next: PriceSnapshot) {
  const prev = await read("current");
  if (prev && prev.updatedAt !== next.updatedAt) await write("previous", prev);
  await write("current", next);
}
