import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowDown, PenLine } from "lucide-react";
import { Paragraphs } from "@/components/site/Paragraphs";
import { PhotoSlot, Portrait } from "@/components/site/Portrait";
import { Reveal } from "@/components/site/Reveal";
import { ShareButtons } from "@/components/site/ShareButtons";
import { TributeLetter } from "@/components/tributes/TributeLetter";
import {
  getBiography,
  getHomeTributes,
  getGalleryPreview,
  getLegacy,
  getProfile,
} from "@/lib/data";
import { formatLongDate } from "@/lib/site";
import { getRequestSiteUrl } from "@/lib/site-server";

export const dynamic = "force-dynamic";

const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];

export default async function HomePage() {
  const [siteUrl, profile, biography, gallery, legacy, homeTributes] = await Promise.all([
    getRequestSiteUrl(),
    getProfile(),
    getBiography(),
    getGalleryPreview(5),
    getLegacy(),
    getHomeTributes(6),
  ]);
  const [firstName, ...rest] = profile.fullName.split(" ");
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: profile.fullName,
    birthDate: profile.dateOfBirth,
    deathDate: profile.dateOfPassing,
    url: siteUrl,
    ...(profile.heroImage
      ? { image: profile.heroImage.startsWith("http") ? profile.heroImage : `${siteUrl}${profile.heroImage}` }
      : {}),
  };

  return (
    <>
      <script
        type="application/ld+json"
        // Escape "<" so user-editable text can never close the script tag.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      {/* A — Hero */}
      <section className="relative overflow-hidden" aria-labelledby="hero-name">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 pt-8 pb-20 sm:px-8 lg:grid-cols-[1.1fr_0.9fr] lg:gap-20 lg:pt-16 lg:pb-28">
          <div className="scroll-recede order-2 text-center lg:order-1 lg:text-left">
            <p className="eyebrow intro" style={{ "--d": "0.35s" } as React.CSSProperties}>In loving memory of</p>
            <h1
              id="hero-name"
              className="mt-6 text-[3.4rem] leading-[0.95] font-light tracking-[-0.02em] sm:text-7xl lg:text-[6.5rem]"
            >
              <span className="intro block" style={{ "--d": "0.5s" } as React.CSSProperties}>{firstName}</span>
              {rest.length > 0 && (
                <span className="intro block italic text-earth" style={{ "--d": "0.7s" } as React.CSSProperties}>{rest.join(" ")}</span>
              )}
            </h1>
            <div className="intro mx-auto mt-8 flex max-w-md items-center justify-center gap-4 text-sm tracking-[0.08em] text-earth lg:mx-0 lg:justify-start" style={{ "--d": "0.95s" } as React.CSSProperties}>
              <time dateTime={profile.dateOfBirth}>{formatLongDate(profile.dateOfBirth)}</time>
              <span aria-hidden className="intro-draw h-px w-8 bg-gold" style={{ "--d": "1.2s" } as React.CSSProperties} />
              <time dateTime={profile.dateOfPassing}>{formatLongDate(profile.dateOfPassing)}</time>
            </div>
            <p className="intro mt-8 font-serif text-2xl italic text-gold-deep sm:text-3xl" style={{ "--d": "1.1s" } as React.CSSProperties}>
              {profile.memorialTitle}
            </p>
            <p className="intro mx-auto mt-6 max-w-xl text-lg leading-relaxed text-earth lg:mx-0" style={{ "--d": "1.25s" } as React.CSSProperties}>
              {profile.introduction}
            </p>
            <div className="intro mt-10 flex flex-col items-center gap-3 sm:flex-row sm:justify-center lg:justify-start" style={{ "--d": "1.45s" } as React.CSSProperties}>
              <Link href="/his-story" className="btn btn-primary w-full sm:w-auto">
                Explore His Life
                <ArrowRight aria-hidden className="size-4" />
              </Link>
              <Link href="/write-a-tribute" className="btn btn-outline w-full sm:w-auto">
                <PenLine aria-hidden className="size-4 text-gold-deep" />
                Share Your Memories
              </Link>
            </div>
          </div>
          <div className="scroll-drift order-1 mx-auto w-full max-w-[19rem] sm:max-w-sm lg:order-2 lg:max-w-none">
            <Portrait
              src={profile.heroImage}
              alt={profile.heroImageAlt}
              name={profile.fullName}
              priority
              intro
              sizes="(min-width: 1024px) 40vw, 320px"
            />
          </div>
        </div>
        <a
          href="#welcome"
          className="absolute bottom-6 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 text-mist lg:flex"
          aria-label="Continue to welcome message"
        >
          <ArrowDown aria-hidden className="intro size-4 animate-bounce motion-reduce:animate-none" style={{ "--d": "2s" } as React.CSSProperties} />
        </a>
      </section>

      {/* B — Welcome */}
      <section id="welcome" className="paper border-y border-sand py-24 sm:py-32" aria-labelledby="welcome-heading">
        <div className="mx-auto grid max-w-7xl gap-14 px-5 sm:px-8 lg:grid-cols-[0.85fr_1.15fr] lg:gap-24">
          <Reveal variant="mask">
            <PhotoSlot
              src={profile.welcomeImage}
              alt={profile.welcomeImageAlt}
              label="Family photograph to come"
              aspect="aspect-[4/5]"
              sizes="(min-width: 1024px) 35vw, 100vw"
            />
          </Reveal>
          <Reveal delay={0.1} className="flex flex-col justify-center">
            <p className="eyebrow">Welcome</p>
            <h2 id="welcome-heading" className="mt-4 text-4xl leading-[1.1] sm:text-5xl">
              {profile.welcomeHeading}
            </h2>
            <Reveal as="span" variant="draw" delay={0.3} className="mt-8 block h-px w-16 bg-gold" />
            <Paragraphs
              text={profile.welcomeMessage}
              className="prose-memorial mt-8 first-letter:float-left first-letter:mr-3 first-letter:font-serif first-letter:text-[4.2rem] first-letter:leading-[0.85] first-letter:text-gold-deep"
            />
          </Reveal>
        </div>
      </section>

      {/* C — His story preview */}
      <section className="py-24 sm:py-32" aria-labelledby="story-heading">
        <div className="mx-auto grid max-w-7xl gap-14 px-5 sm:px-8 lg:grid-cols-2 lg:gap-24">
          <Reveal>
            <p className="eyebrow">His Story</p>
            <h2 id="story-heading" className="mt-4 text-4xl leading-[1.1] sm:text-5xl">
              {profile.storyHeading}
            </h2>
            <p className="prose-memorial mt-8 max-w-lg">{profile.storyPreview}</p>
            <Link href="/his-story" className="btn btn-primary mt-10">
              Read His Story
              <ArrowRight aria-hidden className="size-4" />
            </Link>
          </Reveal>
          <div>
            <Reveal as="span" variant="draw" className="block h-px bg-sand-deep" />
            <ol>
              {biography.map((s, i) => (
                <Reveal as="li" variant="left" delay={0.05 + i * 0.06} key={s.id}>
                  <Link
                    href={`/his-story#${s.slug}`}
                    className="group flex items-baseline gap-6 border-b border-sand-deep py-5 transition-colors hover:bg-sand/30"
                  >
                    <span className="w-10 shrink-0 font-serif text-lg text-gold-deep">{ROMAN[i] ?? i + 1}</span>
                    <span className="flex-1 font-serif text-2xl text-charcoal transition-transform duration-500 group-hover:translate-x-1">
                      {s.title}
                    </span>
                    <ArrowRight aria-hidden className="size-4 text-mist opacity-0 transition-opacity group-hover:opacity-100" />
                  </Link>
                </Reveal>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* D — Photo memories */}
      <section className="bg-sand/45 py-24 sm:py-32" aria-labelledby="photos-heading">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <Reveal>
              <p className="eyebrow">Photo Memories</p>
              <h2 id="photos-heading" className="mt-4 text-4xl leading-[1.1] sm:text-5xl">
                Moments we hold close
              </h2>
            </Reveal>
            <div className="flex items-center gap-6 self-start sm:self-auto">
              <Link href="/share-photos" className="link-underline text-sm font-medium text-gold-deep">
                Share a Photograph
              </Link>
              <Link href="/gallery" className="link-underline text-sm font-medium text-charcoal">
                View All Memories
              </Link>
            </div>
          </div>
          <div className="mt-14 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-12 lg:grid-rows-2">
            {Array.from({ length: 5 }).map((_, i) => {
              const img = gallery[i];
              const layout = [
                "col-span-2 lg:col-span-5 lg:row-span-2 aspect-[4/5] lg:aspect-auto",
                "lg:col-span-4 aspect-[4/3] lg:aspect-auto",
                "lg:col-span-3 aspect-[3/4] lg:aspect-auto",
                "lg:col-span-3 aspect-[3/4] lg:aspect-auto",
                "col-span-2 lg:col-span-4 aspect-[16/9] lg:aspect-auto",
              ][i];
              return (
                <Reveal key={img?.id ?? i} variant="mask" delay={i * 0.12} className={`${layout} relative min-h-0 lg:min-h-[15rem]`}>
                  {img ? (
                    <Link href={`/gallery?photo=${img.id}`} className="group absolute inset-0 overflow-hidden bg-sand">
                      <Image
                        src={img.imageUrl}
                        alt={img.altText || img.caption || "Photograph from the family archive"}
                        fill
                        sizes="(min-width: 1024px) 40vw, 50vw"
                        className="object-cover object-[center_18%] transition-transform duration-[1.2s] ease-[var(--ease-gentle)] group-hover:scale-[1.03]"
                      />
                      {img.caption && (
                        <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-charcoal/70 to-transparent px-4 pt-10 pb-3 text-left text-sm text-ivory opacity-0 transition-opacity duration-500 group-hover:opacity-100 group-focus-visible:opacity-100">
                          {img.caption}
                        </span>
                      )}
                    </Link>
                  ) : (
                    <div className="absolute inset-0">
                      <PhotoSlot
                        src={null}
                        alt={null}
                        aspect="h-full"
                        label={["A portrait", "Family", "Celebrations", "Friends", "Later years"][i] + " — to come"}
                      />
                    </div>
                  )}
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* E — Legacy */}
      <section className="py-24 sm:py-32" aria-labelledby="legacy-heading">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <Reveal className="mx-auto max-w-3xl text-center">
            <p className="eyebrow">His Legacy</p>
            <h2 id="legacy-heading" className="mt-4 text-4xl leading-[1.1] sm:text-5xl lg:text-[3.4rem]">
              {profile.legacyHeading}
            </h2>
            <p className="prose-memorial mx-auto mt-8 max-w-2xl">{profile.legacyIntro}</p>
          </Reveal>
          {legacy.length > 0 && (
            <ul className="mt-16 grid gap-px overflow-hidden border border-sand-deep bg-sand-deep sm:grid-cols-2 lg:grid-cols-4">
              {legacy.map((item, i) => (
                <Reveal as="li" key={item.id} delay={i * 0.1} className="bg-ivory p-8 sm:p-10">
                  <span className="font-serif text-3xl text-gold">{ROMAN[i] ?? i + 1}</span>
                  <h3 className="mt-6 text-2xl leading-snug">{item.title}</h3>
                  <p className={`mt-4 leading-relaxed ${item.isPlaceholder ? "italic text-mist" : "text-earth"}`}>
                    {item.description}
                  </p>
                  {item.isPlaceholder && (
                    <p className="eyebrow mt-6 text-[0.6rem] text-mist">To be shared by the family</p>
                  )}
                </Reveal>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* F — Tributes (featured first, then the most recent) */}
      {homeTributes.tributes.length > 0 && (
        <section className="paper border-y border-sand py-24 sm:py-32" aria-labelledby="tributes-heading">
          <div className="mx-auto max-w-7xl px-5 sm:px-8">
            <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
              <Reveal>
                <p className="eyebrow">Tributes</p>
                <h2 id="tributes-heading" className="mt-4 max-w-2xl text-4xl leading-[1.1] sm:text-5xl">
                  Words from those who loved him
                </h2>
              </Reveal>
              <Link href="/tributes" className="link-underline self-start text-sm font-medium sm:self-auto">
                View all tributes
              </Link>
            </div>
            <ul className="mt-16 gap-8 md:columns-2 lg:columns-3 lg:gap-10">
              {homeTributes.tributes.map((t, i) => (
                <Reveal
                  as="li"
                  key={t.id}
                  variant="scale"
                  delay={(i % 3) * 0.12}
                  // 3 on phones, 4 on tablets, 6 on desktop.
                  className={`mb-10 break-inside-avoid pt-5 ${i >= 4 ? "hidden lg:block" : i >= 3 ? "hidden md:block" : ""}`}
                >
                  <Link href={`/tributes?read=${t.id}`} className="block transition-transform duration-500 hover:-translate-y-1">
                    <TributeLetter tribute={t} excerpt={300} />
                  </Link>
                </Reveal>
              ))}
            </ul>
            <Reveal className="mt-6 flex flex-col items-center gap-4 text-center">
              <Link href="/tributes" className="btn btn-primary">
                {homeTributes.total > 1 ? `View all ${homeTributes.total} tributes` : "View all tributes"}
                <ArrowRight aria-hidden className="size-4" />
              </Link>
              <Link href="/write-a-tribute" className="link-underline text-sm font-medium text-gold-deep">
                Add your own tribute
              </Link>
            </Reveal>
          </div>
        </section>
      )}

      {/* G — Write your tribute */}
      <section className="bg-earth py-24 text-ivory sm:py-32" aria-labelledby="cta-heading">
        <Reveal variant="blur" className="mx-auto max-w-3xl px-5 text-center sm:px-8">
          <p className="eyebrow text-sand">Share a memory</p>
          <h2 id="cta-heading" className="mt-5 text-4xl leading-[1.1] text-ivory sm:text-5xl lg:text-6xl">
            {profile.tributeCtaHeading}
          </h2>
          <p className="mx-auto mt-8 max-w-xl text-lg leading-relaxed text-sand">{profile.tributeCtaMessage}</p>
          <Link href="/write-a-tribute" className="btn mt-10 bg-ivory text-charcoal hover:bg-sand">
            <PenLine aria-hidden className="size-4 text-gold-deep" />
            Write Your Tribute
          </Link>
          <div className="mx-auto mt-14 max-w-xl border-t border-ivory/20 pt-10">
            <p className="text-sm text-sand">Know someone with a memory to share? Invite them.</p>
            <ShareButtons name={profile.fullName} tone="dark" className="mt-5 justify-center" />
          </div>
        </Reveal>
      </section>
    </>
  );
}
