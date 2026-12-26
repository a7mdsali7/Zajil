@AGENTS.md

## Zajil — project notes

- Next.js 16 App Router + Tailwind v4 + Serwist, static export (`output: "export"`) to `./out`.
- Hosted on Cloudflare Workers with Static Assets. `./out` is served via the `ASSETS` binding; Workers KV binding `ZAJIL_KV` backs the single `snapshot:current` record.
- The only server code is `worker/index.ts` — a Workers `fetch` handler that routes `/api/snapshot` and falls through to `env.ASSETS.fetch(request)` for everything else.
- Tailwind v4 tokens live in `src/app/globals.css` via `@theme`. No `tailwind.config.*`.
- Two storage adapters share an interface in `src/lib/storage/`. Dev → IndexedDB only. Prod (`NEXT_PUBLIC_STORAGE=cloudflare`) → fetches `/api/snapshot`, still caches in IndexedDB.
- Admin password validated in the Worker (`env.ZAJIL_ADMIN_PASSWORD`, set via `wrangler secret put`). Never hardcoded in the bundle.
