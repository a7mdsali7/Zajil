<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# AGENTS.md — Zajil

## Project
Zajil (زاجل) is a Sudanese banking/finance content web app.
Arabic-first, RTL, mobile-first.

## Stack
- Next.js 16 (App Router) + React 19 + TypeScript
- Tailwind CSS 4
- Serwist PWA (offline support)
- Cloudflare Workers + KV (ZAJIL_KV) via Wrangler
- idb for client-side IndexedDB storage
- lucide-react for icons

## Commands
- Dev: `pnpm dev`
- Build: `pnpm build`
- Lint: `pnpm lint`
- Typecheck: `tsc --noEmit` (`pnpm typecheck`)
- Preview on Workers: `pnpm preview`
- Deploy: `pnpm deploy`

## Rules
- All user-facing text in Sudanese Arabic unless AHMED says otherwise.
- RTL layout by default; test on mobile widths first.
- Never present unverified banking/financial claims as facts;
  attribute claims to their source and date.
- Never commit secrets. Env values live in `.env.development`
  / `.env.production` and Cloudflare settings, never in git history
  beyond placeholders.
- Keep Zajil separate from Cafeteria Louli and Haddir:
  no shared data, accounts, or content between projects.
- Run lint + typecheck before declaring any change done.
