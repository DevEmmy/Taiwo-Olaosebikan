import type { Metadata } from "next";
import Link from "next/link";
import { PhotoShareForm } from "@/components/gallery/PhotoShareForm";
import { Reveal } from "@/components/site/Reveal";
import { getProfile } from "@/lib/data";
import { formatLifeDates } from "@/lib/site";
import { getSupabaseSecretKey } from "@/lib/supabase/env";
import { JsonLd } from "@/components/site/JsonLd";
import { getRequestSiteUrl } from "@/lib/site-server";
import { breadcrumbSchema, graph, lifeYears, pageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const p = await getProfile();
  return pageMetadata({
    title: "Share Photographs",
    description: `Share your photographs of ${p.fullName} (${lifeYears(p)}) for his family's memorial album.`,
    path: "/share-photos",
    suffix: `${p.fullName} (${lifeYears(p)})`,
  });
}

export default async function SharePhotosPage() {
  const [siteUrl, profile] = await Promise.all([getRequestSiteUrl(), getProfile()]);
  return (
    <div className="mx-auto grid max-w-7xl gap-12 px-5 pt-14 pb-28 sm:px-8 sm:pt-20 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
      <JsonLd data={graph(breadcrumbSchema(siteUrl, [{ name: "Share Photographs", path: "/share-photos" }]))} />
      <Reveal className="lg:sticky lg:top-28 lg:self-start">
        <p className="eyebrow">Share Photographs</p>
        <h1 className="mt-5 text-5xl leading-[1.04] font-light sm:text-6xl">Every picture holds a memory.</h1>
        <p className="prose-memorial mt-6">
          Do you have photographs of him — at home, at work, at a celebration, or simply as you remember him? Share
          them here and help us build his album.
        </p>
        <span aria-hidden className="mt-10 block h-px w-14 bg-gold" />
        <p className="mt-8 font-serif text-2xl text-charcoal">{profile.fullName}</p>
        <p className="mt-1 text-sm text-mist">{formatLifeDates(profile.dateOfBirth, profile.dateOfPassing)}</p>
        <ul className="mt-8 space-y-3 text-sm text-earth">
          <li>• No account needed.</li>
          <li>• Add a title to each photograph.</li>
          <li>• The family approves each photograph before it appears.</li>
        </ul>
        <p className="mt-8 text-sm text-earth">
          Would you rather write a memory?{" "}
          <Link href="/write-a-tribute" className="link-underline font-medium text-charcoal">Write a tribute</Link>.
        </p>
      </Reveal>
      <div>
        {getSupabaseSecretKey() ? (
          <PhotoShareForm name={profile.fullName} />
        ) : (
          <div className="paper border border-sand-deep px-6 py-14 text-center sm:px-12">
            <span aria-hidden className="ornament mx-auto max-w-[8rem] text-[0.55rem]">◆</span>
            <h2 className="mt-8 text-3xl sm:text-4xl">Photo sharing opens soon.</h2>
            <p className="prose-memorial mx-auto mt-5 max-w-md">
              We&apos;re still preparing this part of the memorial. In the meantime, you can send your photographs
              to the family directly, or share a memory in words.
            </p>
            <Link href="/write-a-tribute" className="btn btn-primary mt-8">Write a tribute</Link>
          </div>
        )}
      </div>
    </div>
  );
}
