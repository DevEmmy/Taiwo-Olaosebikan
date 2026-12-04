import "server-only";

import { createHash } from "node:crypto";
import { ANALYTICS_EVENTS, type AnalyticsEvent } from "@/lib/analytics-events";
import { clientIp } from "@/lib/submission-guards";
import { createPublicClient } from "@/lib/supabase/clients";
import { getSupabaseSecretKey } from "@/lib/supabase/env";

const BOT = /bot|crawl|spider|slurp|facebookexternalhit|whatsapp|preview|monitor|headless|lighthouse|curl|wget|python|httpclient/i;

export function deviceOf(ua: string): "mobile" | "tablet" | "desktop" {
  if (/ipad|tablet|kindle|silk|(android(?!.*mobile))/i.test(ua)) return "tablet";
  if (/mobi|iphone|ipod|android|blackberry|opera mini|iemobile/i.test(ua)) return "mobile";
  return "desktop";
}

/** Anonymous visitor id: changes daily, cannot be reversed, no cookies. */
export function visitorId(ip: string, ua: string, day = new Date().toISOString().slice(0, 10)): string {
  const salt = process.env.RATE_LIMIT_SALT || getSupabaseSecretKey() || "memorial-analytics";
  return createHash("sha256").update(`${salt}|${ip}|${ua}|${day}`).digest("hex").slice(0, 32);
}

export function referrerHost(referrer: string | null | undefined, ownHost: string | null): string | null {
  if (!referrer) return null;
  try {
    const host = new URL(referrer).hostname.replace(/^www\./, "");
    if (ownHost && host === ownHost.replace(/^www\./, "").split(":")[0]) return null;
    return host.slice(0, 200);
  } catch {
    return null;
  }
}

export function isAnalyticsEvent(e: unknown): e is AnalyticsEvent {
  return typeof e === "string" && (ANALYTICS_EVENTS as readonly string[]).includes(e);
}

/**
 * Records an event. Never throws and never blocks the visitor: analytics
 * failing must not affect the site.
 */
export async function recordEvent(
  headers: Headers,
  e: { event: AnalyticsEvent; path?: string | null; referrer?: string | null; source?: string | null; detail?: string | null },
): Promise<void> {
  try {
    const ua = headers.get("user-agent") ?? "";
    if (!ua || BOT.test(ua)) return;
    if (headers.get("dnt") === "1" || headers.get("sec-gpc") === "1") return;
    const path = (e.path ?? "/").slice(0, 300);
    if (path.startsWith("/admin") || path.startsWith("/api")) return;
    const db = createPublicClient();
    if (!db) return;
    const { error } = await db.rpc("track_event", {
      p_event: e.event,
      p_path: path,
      p_referrer: referrerHost(e.referrer, headers.get("host")),
      p_source: e.source ? e.source.toLowerCase().replace(/[^a-z0-9._-]/g, "").slice(0, 60) || null : null,
      p_country: (headers.get("cf-ipcountry") ?? "").replace(/[^A-Za-z]/g, "").slice(0, 3) || null,
      p_device: deviceOf(ua),
      p_visitor: visitorId(clientIp(headers), ua),
      p_detail: e.detail ? e.detail.slice(0, 200) : null,
    });
    if (error && !/track_event|function/i.test(error.message)) console.error("[analytics]", error.message);
  } catch (err) {
    console.error("[analytics]", err);
  }
}
