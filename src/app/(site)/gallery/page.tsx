import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ImagePlus } from "lucide-react";
import { GalleryGrid } from "@/components/gallery/GalleryGrid";
import { Reveal } from "@/components/site/Reveal";
import { getGallery, getProfile } from "@/lib/data";
import { JsonLd } from "@/components/site/JsonLd";
import { getRequestSiteUrl } from "@/lib/site-server";
import { absolute, breadcrumbSchema, graph, lifeYears, pageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const p = await getProfile();
  return pageMetadata({
    title: "Photo Gallery",
    description: `Photographs from the life of ${p.fullName} (${lifeYears(p)}): family, friends, celebrations and the moments we hold close.`,
    path: "/gallery",
    suffix: `${p.fullName} (${lifeYears(p)})`,
  });
}

export default async function GalleryPage() {
  const [siteUrl, profile, images] = await Promise.all([getRequestSiteUrl(), getProfile(), getGallery()]);
  return (
    <div className="mx-auto max-w-7xl px-5 pt-16 pb-28 sm:px-8 sm:pt-24">
      <JsonLd data={graph(
        breadcrumbSchema(siteUrl, [{ name: "Gallery", path: "/gallery" }]),
        {
          "@type": "ImageGallery",
          url: `${siteUrl}/gallery`,
          name: `Photographs of ${profile.fullName}`,
          about: { "@id": `${siteUrl}/#person` },
          associatedMedia: images.slice(0, 60).map((img) => ({
            "@type": "ImageObject",
            contentUrl: absolute(siteUrl, img.imageUrl),
            ...(img.caption ? { caption: img.caption } : {}),
            ...(img.altText ? { description: img.altText } : {}),
            ...(img.width && img.height ? { width: img.width, height: img.height } : {}),
          })),
        },
      )} />
      <Reveal className="mb-14 max-w-3xl">
        <p className="eyebrow">Photo Gallery</p>
        <h1 className="mt-5 text-5xl leading-[1.02] font-light sm:text-7xl">
          A life in <span className="italic text-earth">photographs</span>
        </h1>
        <p className="prose-memorial mt-6 max-w-xl">
          Moments from the life of {profile.fullName}, kept together for his family and everyone who loved him.
        </p>
        <Link href="/share-photos" className="btn btn-outline mt-8">
          <ImagePlus aria-hidden className="size-4 text-gold-deep" />
          Share your photographs
        </Link>
      </Reveal>
      <Suspense>
        <GalleryGrid images={images} />
      </Suspense>
      <div className="mt-20 border-t border-sand pt-10 text-center">
        <p className="font-serif text-2xl text-charcoal">Have a photograph of him?</p>
        <p className="mt-2 text-earth">Add it to his album — the family reviews every photograph before it appears.</p>
        <Link href="/share-photos" className="btn btn-primary mt-6">
          <ImagePlus aria-hidden className="size-4" />
          Share Photographs
        </Link>
      </div>
    </div>
  );
}
