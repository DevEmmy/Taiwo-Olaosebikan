import Image from "next/image";
import { Reveal } from "@/components/site/Reveal";
import type { TimelineMilestone } from "@/lib/types";

export function Timeline({ milestones }: { milestones: TimelineMilestone[] }) {
  if (!milestones.length) return null;
  return (
    <ol className="relative mx-auto max-w-5xl">
      {/* Spine: left on mobile, centred on desktop. */}
      <span aria-hidden className="scroll-spine absolute top-2 bottom-2 left-[7px] w-px bg-gold/50 md:left-1/2" />
      {milestones.map((m, i) => {
        const right = i % 2 === 1;
        return (
          <li key={m.id} className="relative pb-14 pl-10 last:pb-0 md:grid md:grid-cols-2 md:gap-16 md:pl-0">
            <Reveal
              as="span"
              variant="scale"
              delay={0.1}
              className={`absolute top-2 left-0 size-[15px] rotate-45 border border-gold md:left-1/2 md:-translate-x-1/2 ${
                m.isPlaceholder ? "bg-ivory" : "bg-gold"
              }`}
            />
            <Reveal variant={right ? "right" : "left"} className={`${right ? "md:col-start-2" : "md:text-right"}`}>
              <p className={`eyebrow ${m.isPlaceholder ? "text-mist" : ""}`}>{m.year}</p>
              <h3 className="mt-2 text-3xl">{m.title}</h3>
              {m.category && <p className="mt-1 text-xs tracking-wide text-mist uppercase">{m.category}</p>}
              <p className={`mt-3 leading-relaxed ${m.isPlaceholder ? "italic text-mist" : "text-earth"}`}>
                {m.description}
              </p>
              {m.isPlaceholder && (
                <p className="eyebrow mt-3 text-[0.6rem] text-mist">Details to be added by the family</p>
              )}
              {m.imageUrl && (
                <div className={`relative mt-5 aspect-[4/3] w-full max-w-sm overflow-hidden bg-sand ${right ? "" : "md:ml-auto"}`}>
                  <Image src={m.imageUrl} alt={m.title} fill sizes="(min-width: 768px) 24rem, 90vw" className="object-cover" />
                </div>
              )}
            </Reveal>
          </li>
        );
      })}
    </ol>
  );
}
