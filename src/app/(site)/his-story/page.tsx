import type { Metadata } from "next";
import Link from "next/link";
import { PenLine } from "lucide-react";
import { Paragraphs } from "@/components/site/Paragraphs";
import { PhotoSlot } from "@/components/site/Portrait";
import { Reveal } from "@/components/site/Reveal";
import { Timeline } from "@/components/story/Timeline";
import { getBiography, getProfile, getTimeline } from "@/lib/data";
import { formatLifeDates } from "@/lib/site";
import { JsonLd } from "@/components/site/JsonLd";
import { getRequestSiteUrl } from "@/lib/site-server";
import { breadcrumbSchema, graph, lifeYears, pageMetadata, personSchema } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const p = await getProfile();
  return pageMetadata({
    title: "His Story",
    description: `The life of ${p.fullName} (${lifeYears(p)}): his story from childhood to family, friendships, values and legacy, with a timeline of his life.`,
    path: "/his-story",
    suffix: `${p.fullName} (${lifeYears(p)})`,
    type: "profile",
  });
}

const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];

export default async function HisStoryPage() {
  const [siteUrl, profile, sections, timeline] = await Promise.all([getRequestSiteUrl(), getProfile(), getBiography(), getTimeline()]);

  return (
    <>
      <JsonLd data={graph(
        breadcrumbSchema(siteUrl, [{ name: "His Story", path: "/his-story" }]),
        { "@type": "AboutPage", url: `${siteUrl}/his-story`, name: `The life of ${profile.fullName}`, mainEntity: { "@id": `${siteUrl}/#person` } },
        personSchema(profile, siteUrl),
      )} />
      {/* Reading progress (browsers with scroll timelines only). */}
      <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-50 hidden h-0.5 supports-[animation-timeline:scroll()]:block motion-reduce:!hidden">
        <div className="scroll-progress h-full bg-gold" />
      </div>
      <header className="mx-auto max-w-4xl px-5 pt-16 pb-20 text-center sm:px-8 sm:pt-24">
        <Reveal>
          <p className="eyebrow">His Story</p>
          <h1 className="mt-5 text-5xl leading-[1.02] font-light sm:text-7xl">
            The life of <span className="italic text-earth">{profile.fullName}</span>
          </h1>
          <p className="mt-6 text-sm tracking-[0.08em] text-earth">
            {formatLifeDates(profile.dateOfBirth, profile.dateOfPassing)}
          </p>
          <Reveal as="span" variant="draw-center" delay={0.3} className="ornament mx-auto mt-10 max-w-[10rem] text-[0.55rem]">◆</Reveal>
          {profile.biography ? (
            <Paragraphs text={profile.biography} className="prose-memorial mx-auto mt-10 max-w-2xl text-left sm:text-center" />
          ) : (
            <p className="prose-memorial mx-auto mt-10 max-w-2xl">{profile.storyPreview}</p>
          )}
        </Reveal>
      </header>

      {/* Chapter index */}
      <nav aria-label="Chapters" className="border-y border-sand bg-paper">
        <ol className="mx-auto flex max-w-7xl gap-2 overflow-x-auto px-5 py-4 text-sm [scrollbar-width:none] sm:px-8">
          {sections.map((s, i) => (
            <li key={s.id} className="shrink-0">
              <a
                href={`#${s.slug}`}
                className="inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-mist transition-colors hover:bg-sand/60 hover:text-charcoal"
              >
                <span className="font-serif text-gold-deep">{ROMAN[i] ?? i + 1}</span>
                {s.title}
              </a>
            </li>
          ))}
          <li className="shrink-0">
            <a href="#timeline" className="inline-flex min-h-11 items-center rounded-full px-4 text-mist hover:bg-sand/60 hover:text-charcoal">
              Timeline
            </a>
          </li>
        </ol>
      </nav>

      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        {sections.map((s, i) => {
          const flip = i % 2 === 1;
          return (
            <section
              key={s.id}
              id={s.slug}
              aria-labelledby={`${s.slug}-title`}
              className="grid scroll-mt-28 items-center gap-10 border-b border-sand py-20 last:border-0 sm:py-28 lg:grid-cols-2 lg:gap-24"
            >
              <Reveal variant="mask" className={flip ? "lg:order-2" : ""}>
                <PhotoSlot
                  src={s.imageUrl}
                  alt={s.imageAlt}
                  label={`${s.title} — photograph to come`}
                  aspect={i % 3 === 0 ? "aspect-[4/5]" : "aspect-[4/3]"}
                  sizes="(min-width: 1024px) 45vw, 100vw"
                />
              </Reveal>
              <Reveal variant={flip ? "left" : "right"} delay={0.15} className={flip ? "lg:order-1" : ""}>
                <p className="font-serif text-xl text-gold-deep">Chapter {ROMAN[i] ?? i + 1}</p>
                <h2 id={`${s.slug}-title`} className="mt-3 text-4xl leading-[1.1] sm:text-5xl">
                  {s.title}
                </h2>
                <Reveal as="span" variant="draw" delay={0.45} className="mt-7 block h-px w-14 bg-gold" />
                {s.isPlaceholder ? (
                  <div className="mt-7 border-l-2 border-gold/50 pl-6">
                    <p className="eyebrow text-[0.62rem] text-mist">This chapter is still being written</p>
                    <p className="mt-3 leading-relaxed text-mist italic">{s.body}</p>
                    <p className="mt-5 text-sm text-earth">
                      Do you have a memory from this part of his life?{" "}
                      <Link href="/write-a-tribute" className="link-underline font-medium text-charcoal">
                        Share it with the family
                      </Link>
                      .
                    </p>
                  </div>
                ) : (
                  <Paragraphs text={s.body} className="prose-memorial mt-7" />
                )}
              </Reveal>
            </section>
          );
        })}
      </div>

      <section id="timeline" aria-labelledby="timeline-heading" className="paper scroll-mt-24 border-t border-sand py-24 sm:py-32">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <Reveal className="mb-16 text-center">
            <p className="eyebrow">A life in moments</p>
            <h2 id="timeline-heading" className="mt-4 text-4xl sm:text-5xl">
              Timeline
            </h2>
          </Reveal>
          <Timeline milestones={timeline} />
        </div>
      </section>

      <section className="py-24 text-center">
        <Reveal className="mx-auto max-w-2xl px-5">
          <h2 className="text-4xl leading-tight sm:text-5xl">{profile.tributeCtaHeading}</h2>
          <p className="prose-memorial mt-6">{profile.tributeCtaMessage}</p>
          <Link href="/write-a-tribute" className="btn btn-primary mt-10">
            <PenLine aria-hidden className="size-4" />
            Write Your Tribute
          </Link>
        </Reveal>
      </section>
    </>
  );
}
