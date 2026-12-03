import type { Metadata } from "next";
import { Reveal } from "@/components/site/Reveal";
import { TributeForm } from "@/components/tributes/TributeForm";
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
    title: "Write a Tribute",
    description: `Share a memory, story or personal tribute in loving memory of ${p.fullName} (${lifeYears(p)}). No account needed.`,
    path: "/write-a-tribute",
    suffix: `${p.fullName} (${lifeYears(p)})`,
  });
}

export default async function WriteTributePage() {
  const [siteUrl, profile] = await Promise.all([getRequestSiteUrl(), getProfile()]);
  return (
    <div className="mx-auto grid max-w-7xl gap-12 px-5 pt-14 pb-28 sm:px-8 sm:pt-20 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
      <JsonLd data={graph(breadcrumbSchema(siteUrl, [{ name: "Write a Tribute", path: "/write-a-tribute" }]))} />
      <Reveal as="div" className="lg:sticky lg:top-28 lg:self-start">
        <p className="eyebrow">Write a Tribute</p>
        <h1 className="mt-5 text-5xl leading-[1.04] font-light sm:text-6xl">{profile.tributeCtaHeading}</h1>
        <p className="prose-memorial mt-6">{profile.tributeCtaMessage}</p>
        <span aria-hidden className="mt-10 block h-px w-14 bg-gold" />
        <p className="mt-8 font-serif text-2xl text-charcoal">{profile.fullName}</p>
        <p className="mt-1 text-sm text-mist">{formatLifeDates(profile.dateOfBirth, profile.dateOfPassing)}</p>
        <ul className="mt-8 space-y-3 text-sm text-earth">
          <li>• No account needed — it takes just a few minutes.</li>
          <li>• Write as much or as little as you like.</li>
          <li>• The family reads every tribute before it is shared.</li>
        </ul>
      </Reveal>
      <div>
        {/* Visitor photo uploads need the server's secret key. */}
        <TributeForm name={profile.fullName} allowPhoto={Boolean(getSupabaseSecretKey())} />
      </div>
    </div>
  );
}
