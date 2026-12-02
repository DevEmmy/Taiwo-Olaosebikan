/**
 * Canonical site URL, resolved from the deployment environment so share links
 * never point at a development host. Client components should prefer
 * `window.location.origin` (see `useSiteUrl`).
 */
export function getSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL;
  if (explicit) return trimSlash(explicit);
  return "http://localhost:3000";
}

function trimSlash(v: string) {
  return v.replace(/\/+$/, "");
}

export function absoluteUrl(path = "/"): string {
  return `${getSiteUrl()}${path.startsWith("/") ? path : `/${path}`}`;
}

export function whatsappInviteMessage(name: string, tributeUrl: string): string {
  return [
    `Hello, we're creating a memorial website in loving memory of ${name}.`,
    "We would love for you to share a memory, story, or personal tribute as we celebrate his life and preserve his legacy.",
    `You can leave your tribute here: ${tributeUrl}`,
    "Thank you for being part of his story.",
  ].join("\n\n");
}

export function whatsappPhotoInviteMessage(name: string, shareUrl: string): string {
  return [
    `Hello, we're gathering photographs of ${name} for his memorial website.`,
    "If you have any pictures of him, we would love for you to add them to his album.",
    `You can share them here: ${shareUrl}`,
    "Thank you for being part of his story.",
  ].join("\n\n");
}

export function whatsappShareUrl(message: string): string {
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}

/** "29 October 1962" — dates are stored as yyyy-mm-dd and rendered in UTC. */
export function formatLongDate(iso: string): string {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export function formatLifeDates(birth: string, passing: string): string {
  return `${formatLongDate(birth)} – ${formatLongDate(passing)}`;
}
