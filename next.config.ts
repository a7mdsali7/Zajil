import type { NextConfig } from "next";
import { randomUUID } from "node:crypto";
import withSerwistInit from "@serwist/next";

const revision = randomUUID();

const withSerwist = withSerwistInit({
  swSrc: "src/app/sw.ts",
  swDest: "public/sw.js",
  disable: process.env.NODE_ENV === "development",
  reloadOnOnline: false,
  additionalPrecacheEntries: [
    { url: "/", revision },
    { url: "/calculator", revision },
    { url: "/chart", revision },
    { url: "/fonts/thmanyah-400.woff2", revision },
    { url: "/fonts/thmanyah-500.woff2", revision },
    { url: "/fonts/thmanyah-700.woff2", revision },
    { url: "/fonts/thmanyah-900.woff2", revision },
  ],
});

const nextConfig: NextConfig = {
  output: "export",
  images: { unoptimized: true },
  turbopack: {},
};

export default withSerwist(nextConfig);
