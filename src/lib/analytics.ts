"use client";

import type { AnalyticsEvent } from "@/lib/analytics-events";

function optedOut(): boolean {
  const n = navigator as Navigator & { globalPrivacyControl?: boolean; doNotTrack?: string };
  return n.doNotTrack === "1" || n.globalPrivacyControl === true;
}

/**
 * Sends an anonymous event to /api/track. Fire-and-forget: never blocks or
 * breaks the page. Respects Do Not Track / Global Privacy Control.
 */
export function track(
  event: AnalyticsEvent,
  data: { path?: string; detail?: string; referrer?: string; source?: string } = {},
) {
  try {
    if (typeof window === "undefined" || optedOut()) return;
    const body = JSON.stringify({
      e: event,
      p: data.path ?? window.location.pathname,
      d: data.detail,
      r: data.referrer,
      s: data.source,
    });
    const blob = new Blob([body], { type: "application/json" });
    if (!navigator.sendBeacon?.("/api/track", blob)) {
      fetch("/api/track", { method: "POST", body, keepalive: true, headers: { "content-type": "application/json" } }).catch(
        () => {},
      );
    }
  } catch {
    // Analytics must never affect the visitor.
  }
}
