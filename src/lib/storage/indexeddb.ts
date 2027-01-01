import type { StorageAdapter } from "./types";
import { AuthError } from "./types";
import { loadLocalSnapshot, saveLocalSnapshot } from "./idb-mirror";

// Local development adapter only (NEXT_PUBLIC_STORAGE=indexeddb).
// The dev password comes from a local, uncommitted env file
// (.env.local: NEXT_PUBLIC_LOCAL_ADMIN_KEY=...). No password value is
// written in source, and with none set, local saves stay disabled.
// Production never uses this adapter: storage/index.ts defaults to
// Cloudflare in production builds.
export const indexedDbAdapter: StorageAdapter = {
  kind: "indexeddb",
  load: loadLocalSnapshot,
  async save(next, password) {
    const devPassword = process.env.NEXT_PUBLIC_LOCAL_ADMIN_KEY;
    if (!devPassword || password !== devPassword) throw new AuthError();
    return saveLocalSnapshot(next);
  },
};

export { mirrorToIdb } from "./idb-mirror";
