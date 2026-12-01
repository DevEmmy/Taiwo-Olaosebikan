import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return [
    { url: absoluteUrl("/"), lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: absoluteUrl("/his-story"), lastModified: now, changeFrequency: "monthly", priority: 0.9 },
    { url: absoluteUrl("/gallery"), lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: absoluteUrl("/tributes"), lastModified: now, changeFrequency: "daily", priority: 0.8 },
    { url: absoluteUrl("/write-a-tribute"), lastModified: now, changeFrequency: "yearly", priority: 0.7 },
  ];
}
