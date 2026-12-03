import type { Metadata } from "next";
import type { MemorialProfile } from "@/lib/types";

/** "1962–2026" */
export function lifeYears(p: MemorialProfile): string {
  return `${p.dateOfBirth.slice(0, 4)}–${p.dateOfPassing.slice(0, 4)}`;
}

/**
 * Names people may search for. Yoruba names are often written either order,
 * so both "Olaosebikan Taiwo" and "Taiwo Olaosebikan" are recognised.
 */
export function nameVariants(fullName: string): string[] {
  const parts = fullName.trim().split(/\s+/);
  const reversed = parts.length > 1 ? [...parts].reverse().join(" ") : null;
  return [fullName, ...(reversed && reversed !== fullName ? [reversed] : [])];
}

export function absolute(base: string, path: string): string {
  if (/^https?:\/\//.test(path)) return path;
  return `${base}${path.startsWith("/") ? "" : "/"}${path}`;
}

/** Shortens text for meta descriptions without cutting a word in half. */
export function excerpt(text: string, max = 155): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max - 1).replace(/\s+\S*$/, "")}…`;
}

/**
 * Consistent metadata for a page: title, description, canonical URL and the
 * matching Open Graph / Twitter fields (so shared links show the page's own
 * title, not the site's).
 */
export function pageMetadata({
  title,
  description,
  path,
  type = "website",
  noindex = false,
  images,
  absoluteTitle = false,
  suffix,
}: {
  title: string;
  description: string;
  path: string;
  type?: "website" | "article" | "profile";
  noindex?: boolean;
  /** Preview images; "own" when the page has its own opengraph-image file. */
  images?: string[] | "own";
  /** Use the title as-is, without the site-wide " · Name (years)" ending. */
  absoluteTitle?: boolean;
  /** Added to the shared (Open Graph) title, e.g. "Olaosebikan Taiwo (1962–2026)". */
  suffix?: string;
}): Metadata {
  const shareTitle = suffix ? `${title} · ${suffix}` : title;
  // Setting openGraph on a page replaces the site-wide preview image, so name
  // it explicitly (the portrait preview unless the page has its own).
  const previews = images === "own" ? undefined : (images ?? ["/opengraph-image"]);
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: { canonical: path },
    openGraph: { title: shareTitle, description, url: path, type, ...(previews ? { images: previews } : {}) },
    twitter: { card: "summary_large_image", title: shareTitle, description, ...(previews ? { images: previews } : {}) },
    ...(noindex ? { robots: { index: false, follow: true } } : {}),
  };
}

// ---------------------------------------------------------------------------
// Structured data (schema.org JSON-LD)
// ---------------------------------------------------------------------------

export function personSchema(p: MemorialProfile, base: string) {
  const names = nameVariants(p.fullName);
  return {
    "@type": "Person",
    "@id": `${base}/#person`,
    name: p.fullName,
    ...(names.length > 1 ? { alternateName: names.slice(1) } : {}),
    birthDate: p.dateOfBirth,
    deathDate: p.dateOfPassing,
    description: `${p.memorialTitle}. ${p.tagline}`,
    url: `${base}/`,
    ...(p.heroImage ? { image: absolute(base, p.heroImage) } : {}),
  };
}

export function websiteSchema(p: MemorialProfile, base: string) {
  return {
    "@type": "WebSite",
    "@id": `${base}/#website`,
    url: `${base}/`,
    name: `${p.fullName} — ${p.memorialTitle}`,
    alternateName: nameVariants(p.fullName).map((n) => `${n} Memorial`),
    inLanguage: "en-GB",
    about: { "@id": `${base}/#person` },
  };
}

export function breadcrumbSchema(base: string, trail: { name: string; path: string }[]) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: [{ name: "Home", path: "/" }, ...trail].map((t, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: t.name,
      item: absolute(base, t.path),
    })),
  };
}

/** Wraps nodes in a single @graph document. */
export function graph(...nodes: object[]) {
  return { "@context": "https://schema.org", "@graph": nodes };
}
