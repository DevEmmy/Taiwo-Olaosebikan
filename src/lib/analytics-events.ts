/** Events the site records (kept in step with the analytics_events check constraint). */
export const ANALYTICS_EVENTS = [
  "page_view",
  "share_whatsapp",
  "share_native",
  "copy_link",
  "tribute_started",
  "tribute_submitted",
  "photos_submitted",
  "tribute_opened",
  "photo_opened",
  "gallery_filtered",
] as const;

export type AnalyticsEvent = (typeof ANALYTICS_EVENTS)[number];

export const EVENT_LABELS: Record<AnalyticsEvent, string> = {
  page_view: "Page view",
  share_whatsapp: "Shared on WhatsApp",
  share_native: "Shared (phone share menu)",
  copy_link: "Copied link",
  tribute_started: "Started writing a tribute",
  tribute_submitted: "Sent a tribute",
  photos_submitted: "Shared photographs",
  tribute_opened: "Opened a tribute",
  photo_opened: "Opened a photograph",
  gallery_filtered: "Filtered the gallery",
};

/** Friendly names for ?ref= tags and referring websites. */
export function sourceName(raw: string): string {
  const s = raw.toLowerCase();
  if (s === "qr") return "QR code";
  if (s === "flyer") return "Flyer";
  if (s.includes("whatsapp") || s === "wa.me") return "WhatsApp";
  if (s.includes("facebook") || s === "fb" || s === "m.facebook.com") return "Facebook";
  if (s.includes("instagram")) return "Instagram";
  if (s === "t.co" || s.includes("twitter") || s === "x.com") return "X (Twitter)";
  if (s.includes("linkedin") || s === "lnkd.in") return "LinkedIn";
  if (s.includes("google")) return "Google";
  if (s.includes("bing")) return "Bing";
  if (s.includes("tiktok")) return "TikTok";
  return raw;
}
