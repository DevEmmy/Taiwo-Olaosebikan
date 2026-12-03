import type { MetadataRoute } from "next";
import { getProfile } from "@/lib/data";

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const p = await getProfile();
  return {
    name: `${p.fullName} — ${p.memorialTitle}`,
    short_name: p.fullName,
    description: `In loving memory of ${p.fullName}. ${p.tagline}`,
    start_url: "/",
    display: "standalone",
    background_color: "#F7F3EC",
    theme_color: "#F7F3EC",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/apple-icon", sizes: "180x180", type: "image/png" },
    ],
  };
}
