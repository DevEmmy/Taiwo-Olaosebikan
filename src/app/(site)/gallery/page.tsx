import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { GalleryGrid } from "@/components/gallery/GalleryGrid";
import { Reveal } from "@/components/site/Reveal";
import { getGallery, getProfile } from "@/lib/data";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const p = await getProfile();
  return {
    title: "Photo Gallery",
    description: `Photographs from the life of ${p.fullName}: family, friends, celebrations and the moments we hold close.`,
    alternates: { canonical: "/gallery" },
  };
}

export default async function GalleryPage() {
  const [profile, images] = await Promise.all([getProfile(), getGallery()]);
  return (
    <div className="mx-auto max-w-7xl px-5 pt-16 pb-28 sm:px-8 sm:pt-24">
      <Reveal className="mb-14 max-w-3xl">
        <p className="eyebrow">Photo Gallery</p>
        <h1 className="mt-5 text-5xl leading-[1.02] font-light sm:text-7xl">
          A life in <span className="italic text-earth">photographs</span>
        </h1>
        <p className="prose-memorial mt-6 max-w-xl">
          Moments from the life of {profile.fullName}, kept together for his family and everyone who loved him.
        </p>
      </Reveal>
      <Suspense>
        <GalleryGrid images={images} />
      </Suspense>
      <div className="mt-20 border-t border-sand pt-10 text-center">
        <p className="text-earth">Have a photograph of him?</p>
        <Link href="/write-a-tribute" className="btn btn-outline mt-5">
          Share it with your tribute
        </Link>
      </div>
    </div>
  );
}
