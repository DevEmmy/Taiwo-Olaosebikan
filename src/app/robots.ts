import type { MetadataRoute } from "next";
import { getRequestSiteUrl } from "@/lib/site-server";

export const dynamic = "force-dynamic";

export default async function robots(): Promise<MetadataRoute.Robots> {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api"] },
    sitemap: `${await getRequestSiteUrl()}/sitemap.xml`,
  };
}
