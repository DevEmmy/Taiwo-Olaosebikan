import type { MetadataRoute } from "next";
import { getRequestSiteUrl } from "@/lib/site-server";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = await getRequestSiteUrl();
  const now = new Date();
  return [
    { url: `${base}/`, lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/his-story`, lastModified: now, changeFrequency: "monthly", priority: 0.9 },
    { url: `${base}/gallery`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/tributes`, lastModified: now, changeFrequency: "daily", priority: 0.8 },
    { url: `${base}/write-a-tribute`, lastModified: now, changeFrequency: "yearly", priority: 0.7 },
    { url: `${base}/share-photos`, lastModified: now, changeFrequency: "yearly", priority: 0.6 },
  ];
}
