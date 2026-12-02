import type { Metadata, Viewport } from "next";
import "@fontsource-variable/cormorant-garamond";
import "@fontsource-variable/cormorant-garamond/wght-italic.css";
import "@fontsource-variable/inter";
import "./globals.css";
import { getProfile } from "@/lib/data";
import { formatLifeDates } from "@/lib/site";
import { getRequestSiteUrl } from "@/lib/site-server";

export async function generateMetadata(): Promise<Metadata> {
  const p = await getProfile();
  const dates = formatLifeDates(p.dateOfBirth, p.dateOfPassing);
  const title = `${p.fullName} · ${p.memorialTitle}`;
  const description = `In loving memory of ${p.fullName}, ${dates}. ${p.tagline} Share a memory, a photograph or a personal tribute.`;
  return {
    metadataBase: new URL(await getRequestSiteUrl()),
    title: { default: title, template: `%s · ${p.fullName}` },
    description,
    alternates: { canonical: "/" },
    openGraph: {
      type: "website",
      siteName: `${p.fullName} — ${p.memorialTitle}`,
      title,
      description,
      locale: "en_GB",
    },
    twitter: { card: "summary_large_image", title, description },
    robots: { index: true, follow: true },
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
