import { openDB, type IDBPDatabase } from "idb";
import type { PriceSnapshot } from "../types";
import type { LoadResult } from "./types";

// Local IndexedDB mirror only: instant/offline display of the last
// known snapshot. No password or admin logic lives here, so this file
// is safe in the production build.
const DB_NAME = "zajil";
const STORE = "snapshots";
const DB_VERSION = 1;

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

export async function loadLocalSnapshot(): Promise<LoadResult> {
  const [current, previous] = await Promise.all([read("current"), read("previous")]);
  return { current, previous };
}

export async function saveLocalSnapshot(next: PriceSnapshot): Promise<PriceSnapshot> {
  const prev = await read("current");
  if (prev) await write("previous", prev);
  await write("current", next);
  return next;
}

// Helper used by the Cloudflare adapter to keep a local mirror for offline use.
export async function mirrorToIdb(next: PriceSnapshot) {
  const prev = await read("current");
  if (prev && prev.updatedAt !== next.updatedAt) await write("previous", prev);
  await write("current", next);
}
