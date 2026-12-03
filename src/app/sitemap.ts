import type { MetadataRoute } from "next";
import { getGallery, getProfile } from "@/lib/data";
import { absolute } from "@/lib/seo";
import { createPublicClient } from "@/lib/supabase/clients";
import { getRequestSiteUrl } from "@/lib/site-server";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = await getRequestSiteUrl();
  const [profile, gallery] = await Promise.all([getProfile(), getGallery()]);
  const updated = profile.updatedAt ? new Date(profile.updatedAt) : new Date();

  // Every approved tribute has its own page.
  let tributes: { id: string; updated_at: string }[] = [];
  const db = createPublicClient();
  if (db) {
    const { data } = await db
      .from("tributes")
      .select("id, updated_at")
      .eq("status", "approved")
      .order("created_at", { ascending: false })
      .limit(5000);
    tributes = data ?? [];
  }
  const latestTribute = tributes.reduce<Date | null>((d, t) => {
    const u = new Date(t.updated_at);
    return !d || u > d ? u : d;
  }, null);

  const photo = (url: string) => absolute(base, url);
  return [
    {
      url: `${base}/`,
      lastModified: updated,
      changeFrequency: "weekly",
      priority: 1,
      ...(profile.heroImage ? { images: [photo(profile.heroImage)] } : {}),
    },
    { url: `${base}/his-story`, lastModified: updated, changeFrequency: "monthly", priority: 0.9 },
    {
      url: `${base}/gallery`,
      lastModified: updated,
      changeFrequency: "weekly",
      priority: 0.8,
      images: gallery.slice(0, 1000).map((g) => photo(g.imageUrl)),
    },
    { url: `${base}/tributes`, lastModified: latestTribute ?? updated, changeFrequency: "daily", priority: 0.8 },
    ...tributes.map((t) => ({
      url: `${base}/tributes/${t.id}`,
      lastModified: new Date(t.updated_at),
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
    { url: `${base}/write-a-tribute`, changeFrequency: "yearly", priority: 0.5 },
    { url: `${base}/share-photos`, changeFrequency: "yearly", priority: 0.4 },
  ];
}
