import "server-only";

import { headers } from "next/headers";

/**
 * Site origin for the current request: NEXT_PUBLIC_SITE_URL when set,
 * otherwise the host the visitor actually used (e.g. *.workers.dev or your
 * custom domain), so metadata and links are right even before it's configured.
 */
export async function getRequestSiteUrl(): Promise<string> {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL;
  if (explicit) return explicit.replace(/\/+$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  if (!host) return "http://localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}
