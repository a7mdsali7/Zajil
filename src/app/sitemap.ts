import type { MetadataRoute } from "next";

export const dynamic = "force-static";

const BASE = "https://zajil.zajilsudan.workers.dev";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: `${BASE}/`,
      changeFrequency: "hourly",
      priority: 1,
    },
    {
      url: `${BASE}/calculator`,
      changeFrequency: "weekly",
      priority: 0.7,
    },
  ];
}
