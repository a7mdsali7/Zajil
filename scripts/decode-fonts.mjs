// Fonts ship in the repo as base64 text (repo upload is text-only).
// On Cloudflare the Worker decodes them on serve; on Vercel there is no
// Worker, so decode them into public/fonts/*.woff2 before building.
// Idempotent: safe to run on every build, on both platforms.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const fontsDir = join(dirname(fileURLToPath(import.meta.url)), "..", "public", "fonts");

for (const name of readdirSync(fontsDir)) {
  if (!name.endsWith(".woff2.b64")) continue;
  const out = join(fontsDir, name.slice(0, -".b64".length));
  const b64 = readFileSync(join(fontsDir, name), "utf8").trim();
  writeFileSync(out, Buffer.from(b64, "base64"));
  console.log(`decoded ${name} -> ${out}`);
}
