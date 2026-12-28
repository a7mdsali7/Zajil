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
      url: `${BASE}/chart`,
      changeFrequency: "daily",
      priority: 0.8,
    },
    {
      url: `${BASE}/calculator`,
      changeFrequency: "weekly",
      priority: 0.7,
    },
    {
      url: `${BASE}/about`,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${BASE}/terms`,
      changeFrequency: "monthly",
      priority: 0.4,
    },
    {
      url: `${BASE}/privacy`,
      changeFrequency: "monthly",
      priority: 0.4,
    },
    {
      url: `${BASE}/contact`,
      changeFrequency: "monthly",
      priority: 0.5,
    },
  ];
}
