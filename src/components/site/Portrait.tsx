import Image from "next/image";

/**
 * Arched portrait frame. Without a photograph it shows a quiet monogram,
 * never a generated face.
 */
export function Portrait({
  src,
  alt,
  name,
  priority = false,
  className = "",
  sizes = "(min-width: 1024px) 40vw, 80vw",
  intro = false,
}: {
  src: string | null;
  alt: string | null;
  name: string;
  priority?: boolean;
  className?: string;
  sizes?: string;
  /** Play the opening unveil (homepage hero). */
  intro?: boolean;
}) {
  const initials = name
    .split(/\s+/)
    .map((w) => w[0])
    .join("");
  return (
    <div className={`relative ${className}`}>
      {/* Offset outline gives the frame depth without a heavy shadow. */}
      <div
        aria-hidden
        className={`absolute inset-0 translate-x-3 translate-y-3 rounded-t-full border border-gold/50 sm:translate-x-4 sm:translate-y-4 ${intro ? "intro-outline" : ""}`}
        style={intro ? ({ "--d": "1.1s" } as React.CSSProperties) : undefined}
      />
      <div
        className={`relative aspect-[4/5] overflow-hidden rounded-t-full bg-sand ${intro ? "intro-unveil" : ""}`}
        style={intro ? ({ "--d": "0.15s" } as React.CSSProperties) : undefined}
      >
        {src ? (
          <Image
            src={src}
            alt={alt || `Portrait of ${name}`}
            fill
            priority={priority}
            sizes={sizes}
            className="object-cover object-top"
          />
        ) : (
          <div
            role="img"
            aria-label={`A portrait of ${name} will appear here`}
            className="paper absolute inset-0 flex flex-col items-center justify-center gap-5 bg-sand"
            style={{ backgroundColor: "var(--color-sand)" }}
          >
            <div className="absolute inset-4 rounded-t-full border border-gold/40 sm:inset-6" />
            <span className="font-serif text-7xl font-light italic text-gold sm:text-8xl">{initials}</span>
            <span className="ornament w-24 text-[0.5rem]">◆</span>
            <span className="eyebrow text-[0.62rem] text-earth/70">Portrait to come</span>
          </div>
        )}
      </div>
    </div>
  );
}

/** Rectangular photo slot used across editorial layouts. */
export function PhotoSlot({
  src,
  alt,
  label = "Photograph to come",
  aspect = "aspect-[4/3]",
  sizes = "(min-width: 1024px) 50vw, 100vw",
  className = "",
}: {
  src: string | null;
  alt: string | null;
  label?: string;
  aspect?: string;
  sizes?: string;
  className?: string;
}) {
  return (
    <div className={`relative overflow-hidden bg-sand ${aspect} ${className}`}>
      {src ? (
        <Image src={src} alt={alt ?? ""} fill sizes={sizes} className="object-cover object-[center_18%]" />
      ) : (
        <div className="paper absolute inset-0 flex items-center justify-center" style={{ backgroundColor: "var(--color-sand)" }}>
          <div className="absolute inset-3 border border-gold/35" />
          <span className="eyebrow px-6 text-center text-[0.62rem] text-earth/60">{label}</span>
        </div>
      )}
    </div>
  );
}
