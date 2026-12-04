import { type NextRequest } from "next/server";
import { isAnalyticsEvent, recordEvent } from "@/lib/analytics-server";

export const runtime = "nodejs";

/** Receives anonymous page views and activity from the site (navigator.sendBeacon). */
export async function POST(request: NextRequest) {
  try {
    const text = await request.text();
    if (text.length <= 2048) {
      const body = JSON.parse(text) as Record<string, unknown>;
      const str = (v: unknown) => (typeof v === "string" ? v : null);
      // Visitors can only report activity that happens in the browser;
      // submissions are recorded by the server itself.
      if (isAnalyticsEvent(body.e) && body.e !== "tribute_submitted" && body.e !== "photos_submitted") {
        await recordEvent(request.headers, {
          event: body.e,
          path: str(body.p),
          referrer: str(body.r),
          source: str(body.s),
          detail: str(body.d),
        });
      }
    }
  } catch {
    // Ignore malformed beacons.
  }
  return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
}
