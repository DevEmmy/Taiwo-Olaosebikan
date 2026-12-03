import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, PenLine } from "lucide-react";
import { JsonLd } from "@/components/site/JsonLd";
import { Reveal } from "@/components/site/Reveal";
import { ShareButtons } from "@/components/site/ShareButtons";
import { Signature, formatSubmitted } from "@/components/tributes/TributeLetter";
import { relationshipLabel } from "@/lib/constants";
import { getApprovedTribute, getProfile } from "@/lib/data";
import { absolute, breadcrumbSchema, excerpt, graph, pageMetadata } from "@/lib/seo";
import { getRequestSiteUrl } from "@/lib/site-server";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

function headline(t: { title: string | null; contributorName: string }) {
  return t.title || `A tribute from ${t.contributorName}`;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const [tribute, profile] = await Promise.all([getApprovedTribute(id), getProfile()]);
  if (!tribute) return { title: "Tribute not found", robots: { index: false } };
  return pageMetadata({
    title: `${headline(tribute)} — a tribute to ${profile.fullName}`,
    description: `${tribute.contributorName} (${relationshipLabel(tribute.relationship).toLowerCase()}) remembers ${profile.fullName}: “${excerpt(tribute.message, 120)}”`,
    path: `/tributes/${tribute.id}`,
    type: "article",
    images: "own",
    absoluteTitle: true,
  });
}

export default async function TributePage({ params }: Props) {
  const { id } = await params;
  const [siteUrl, profile, tribute] = await Promise.all([getRequestSiteUrl(), getProfile(), getApprovedTribute(id)]);
  if (!tribute) notFound();
  const title = headline(tribute);

  return (
    <article className="mx-auto max-w-3xl px-5 pt-12 pb-28 sm:px-8 sm:pt-16" aria-labelledby="tribute-title">
      <JsonLd
        data={graph(
          breadcrumbSchema(siteUrl, [
            { name: "Tributes", path: "/tributes" },
            { name: title, path: `/tributes/${tribute.id}` },
          ]),
          {
            "@type": "Article",
            headline: title.slice(0, 110),
            articleBody: tribute.message,
            datePublished: tribute.createdAt,
            url: `${siteUrl}/tributes/${tribute.id}`,
            author: { "@type": "Person", name: tribute.contributorName },
            about: {
              "@type": "Person",
              "@id": `${siteUrl}/#person`,
              name: profile.fullName,
              birthDate: profile.dateOfBirth,
              deathDate: profile.dateOfPassing,
            },
            isPartOf: { "@id": `${siteUrl}/#website` },
            ...(tribute.imageUrl && !tribute.imageUrl.includes("token=") ? { image: absolute(siteUrl, tribute.imageUrl) } : {}),
          },
        )}
      />

      <nav aria-label="Breadcrumb" className="text-sm text-mist">
        <Link href="/tributes" className="inline-flex min-h-11 items-center gap-2 hover:text-charcoal">
          <ArrowLeft aria-hidden className="size-4" /> All tributes
        </Link>
      </nav>

      <Reveal className="paper relative mt-6 border border-sand-deep px-6 pt-14 pb-10 sm:px-14 sm:pt-16 sm:pb-14">
        <span aria-hidden className="absolute -top-6 left-6 font-serif text-8xl leading-none text-gold/70 sm:left-14">“</span>
        <p className="eyebrow">A tribute to {profile.fullName}</p>
        <h1 id="tribute-title" className="mt-4 text-4xl leading-tight sm:text-5xl">{title}</h1>
        <p className="mt-3 text-sm text-mist">
          <time dateTime={tribute.createdAt}>{formatSubmitted(tribute.createdAt)}</time>
        </p>
        <span aria-hidden className="mt-6 block h-px w-14 bg-gold" />
        {tribute.imageUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={tribute.imageUrl}
            alt={`Photograph shared by ${tribute.contributorName}`}
            className="mt-8 max-h-[70vh] w-full bg-sand object-contain"
          />
        )}
        <div className="letter mt-8 whitespace-pre-line">{tribute.message}</div>
        <div className="mt-10 border-t border-sand pt-6">
          <Signature tribute={tribute} />
        </div>
      </Reveal>

      <section className="mt-12 text-center" aria-label="Share this tribute">
        <p className="text-sm text-earth">Share this tribute</p>
        <ShareButtons
          name={profile.fullName}
          variant="link"
          path={`/tributes/${tribute.id}`}
          shareTitle={`${title} — a tribute to ${profile.fullName}`}
          className="mt-4 justify-center"
        />
      </section>

      <section className="mt-16 border-t border-sand pt-12 text-center">
        <h2 className="text-3xl sm:text-4xl">{profile.tributeCtaHeading}</h2>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Link href="/write-a-tribute" className="btn btn-primary">
            <PenLine aria-hidden className="size-4" /> Write your own tribute
          </Link>
          <Link href="/tributes" className="btn btn-outline">Read more tributes</Link>
        </div>
      </section>
    </article>
  );
}
