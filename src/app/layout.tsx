import type { Metadata, Viewport } from "next";
import "@fontsource-variable/cormorant-garamond";
import "@fontsource-variable/cormorant-garamond/wght-italic.css";
import "@fontsource-variable/inter";
import "./globals.css";
import { getProfile } from "@/lib/data";
import { formatLifeDates } from "@/lib/site";
import { lifeYears, nameVariants } from "@/lib/seo";
import { getRequestSiteUrl } from "@/lib/site-server";

export async function generateMetadata(): Promise<Metadata> {
  const p = await getProfile();
  const dates = formatLifeDates(p.dateOfBirth, p.dateOfPassing);
  const years = lifeYears(p);
  const title = `${p.fullName} (${years}) · ${p.memorialTitle}`;
  const description = `Memorial for ${p.fullName}, ${dates}. Read his story, see photographs, and share a tribute or memory with his family. ${p.tagline}`;
  const siteName = `${p.fullName} — ${p.memorialTitle}`;
  const google = process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION;
  const bing = process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION;
  return {
    metadataBase: new URL(await getRequestSiteUrl()),
    title: { default: title, template: `%s · ${p.fullName} (${years})` },
    description,
    applicationName: siteName,
    keywords: [
      ...nameVariants(p.fullName),
      `${p.fullName} memorial`,
      `${p.fullName} tributes`,
      `${p.fullName} obituary`,
      p.memorialTitle,
    ],
    alternates: { canonical: "/" },
    openGraph: { type: "website", siteName, title, description, url: "/", locale: "en_GB" },
    twitter: { card: "summary_large_image", title, description },
    robots: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 },
    formatDetection: { telephone: false, email: false, address: false },
    ...(google || bing
      ? { verification: { ...(google ? { google } : {}), ...(bing ? { other: { "msvalidate.01": bing } } : {}) } }
      : {}),
  };
}

export const viewport: Viewport = {
  themeColor: "#f7f3ec",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB">
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
