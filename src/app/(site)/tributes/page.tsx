import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PenLine } from "lucide-react";
import { Reveal } from "@/components/site/Reveal";
import { ShareButtons } from "@/components/site/ShareButtons";
import { TributeLetter } from "@/components/tributes/TributeLetter";
import { TributeWall } from "@/components/tributes/TributeWall";
import { getApprovedTributes, getFeaturedTributes, getProfile } from "@/lib/data";
import { JsonLd } from "@/components/site/JsonLd";
import { getRequestSiteUrl } from "@/lib/site-server";
import { breadcrumbSchema, graph, lifeYears, pageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const p = await getProfile();
  return pageMetadata({
    title: "Tributes and Memories",
    description: `Letters, stories and memories shared by the family, friends and colleagues of ${p.fullName} (${lifeYears(p)}).`,
    path: "/tributes",
    suffix: `${p.fullName} (${lifeYears(p)})`,
  });
}

export default async function TributesPage() {
  const [siteUrl, profile, featured, { tributes, hasMore, total }] = await Promise.all([
    getRequestSiteUrl(),
    getProfile(),
    getFeaturedTributes(2),
    getApprovedTributes(1),
  ]);

  return (
    <>
      <JsonLd data={graph(
        breadcrumbSchema(siteUrl, [{ name: "Tributes", path: "/tributes" }]),
        {
          "@type": "CollectionPage",
          url: `${siteUrl}/tributes`,
          name: `Tributes to ${profile.fullName}`,
          about: { "@id": `${siteUrl}/#person` },
          mainEntity: {
            "@type": "ItemList",
            numberOfItems: total,
            itemListElement: tributes.map((t, i) => ({
              "@type": "ListItem",
              position: i + 1,
              url: `${siteUrl}/tributes/${t.id}`,
              name: t.title || `A tribute from ${t.contributorName}`,
            })),
          },
        },
      )} />
      <header className="mx-auto max-w-7xl px-5 pt-16 pb-16 sm:px-8 sm:pt-24">
        <Reveal className="grid gap-10 lg:grid-cols-[1.4fr_1fr] lg:items-end">
          <div>
            <p className="eyebrow">Tributes and Memories</p>
            <h1 className="mt-5 text-5xl leading-[1.02] font-light sm:text-7xl">
              Letters of <span className="italic text-earth">love and remembrance</span>
            </h1>
          </div>
          <div>
            <p className="prose-memorial">
              Stories and memories shared by the people whose lives he touched.
              {total > 0 && ` ${total} ${total === 1 ? "tribute has" : "tributes have"} been shared so far.`}
            </p>
            <Link href="/write-a-tribute" className="btn btn-primary mt-6">
              <PenLine aria-hidden className="size-4" />
              Write a Tribute
            </Link>
          </div>
        </Reveal>
      </header>

      {featured.length > 0 && (
        <section aria-labelledby="featured-heading" className="paper border-y border-sand py-20">
          <div className="mx-auto max-w-7xl px-5 sm:px-8">
            <h2 id="featured-heading" className="eyebrow">
              Featured tributes
            </h2>
            <div className="mt-10 grid gap-10 lg:grid-cols-2">
              {featured.map((t, i) => (
                <Reveal key={t.id} variant="scale" delay={i * 0.12}>
                  <Link href={`/tributes/${t.id}`} className="block h-full">
                    <TributeLetter tribute={t} excerpt={520} />
                  </Link>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      <section aria-label="All tributes" className="mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-24">
        {tributes.length > 0 ? (
          <Suspense>
            <TributeWall initial={tributes} hasMore={hasMore} />
          </Suspense>
        ) : (
          <Reveal className="mx-auto max-w-xl py-10 text-center">
            <span aria-hidden className="ornament mx-auto max-w-[8rem] text-[0.55rem]">◆</span>
            <p className="mt-8 font-serif text-3xl text-charcoal">The first words are waiting to be written.</p>
            <p className="prose-memorial mt-5">
              Tributes appear here once the family has read them. Yours could be the first — a memory, a story, or
              simply a few words about what he meant to you.
            </p>
            <Link href="/write-a-tribute" className="btn btn-primary mt-8">
              <PenLine aria-hidden className="size-4" />
              Write the first tribute
            </Link>
          </Reveal>
        )}
      </section>

      <section className="border-t border-sand bg-sand/40 py-20">
        <div className="mx-auto max-w-2xl px-5 text-center">
          <h2 className="text-3xl sm:text-4xl">Help gather his story</h2>
          <p className="prose-memorial mt-4">
            Share this page with family, friends and colleagues so they can add their memories too.
          </p>
          <ShareButtons name={profile.fullName} className="mt-8 justify-center" />
        </div>
      </section>
    </>
  );
}
