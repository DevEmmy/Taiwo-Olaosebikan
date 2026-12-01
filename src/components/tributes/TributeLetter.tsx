import Image from "next/image";
import { relationshipLabel } from "@/lib/constants";
import type { PublicTribute } from "@/lib/types";

export function formatSubmitted(iso: string) {
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" }).format(
    new Date(iso),
  );
}

export function Signature({ tribute }: { tribute: PublicTribute }) {
  return (
    <div className="flex items-center gap-4">
      {tribute.imageUrl ? (
        <div className="relative size-12 shrink-0 overflow-hidden rounded-full bg-sand">
          <Image
            src={tribute.imageUrl}
            alt=""
            fill
            sizes="48px"
            className="object-cover"
            unoptimized
          />
        </div>
      ) : (
        <span
          aria-hidden
          className="grid size-12 shrink-0 place-items-center rounded-full border border-gold/50 font-serif text-xl italic text-gold-deep"
        >
          {tribute.contributorName.trim()[0]}
        </span>
      )}
      <div className="min-w-0">
        <p className="font-medium text-charcoal">{tribute.contributorName}</p>
        <p className="text-sm text-mist">
          {relationshipLabel(tribute.relationship)}
          {tribute.location ? ` · ${tribute.location}` : ""}
        </p>
      </div>
    </div>
  );
}

/** Featured tribute presented as a personal letter. */
export function TributeLetter({ tribute, excerpt = 420 }: { tribute: PublicTribute; excerpt?: number }) {
  const long = tribute.message.length > excerpt;
  const text = long ? `${tribute.message.slice(0, excerpt).replace(/\s+\S*$/, "")}…` : tribute.message;
  return (
    <figure className="paper relative flex h-full flex-col border border-sand-deep/70 p-7 sm:p-10">
      <span aria-hidden className="absolute -top-5 left-7 font-serif text-7xl leading-none text-gold/70 sm:left-10">
        “
      </span>
      {tribute.title && <p className="font-serif text-2xl italic text-charcoal">{tribute.title}</p>}
      <blockquote className="letter mt-4 flex-1 whitespace-pre-line text-[1.2rem]">{text}</blockquote>
      <figcaption className="mt-8 border-t border-sand pt-6">
        <Signature tribute={tribute} />
      </figcaption>
    </figure>
  );
}
