/**
 * Animates content as it scrolls into view, and gently out again as it leaves.
 *
 * Content is visible by default (no JavaScript, crawlers, link previews,
 * reduced motion). `RevealObserver` drives the classes; styles live in
 * globals.css under "Motion".
 */
export type RevealVariant = "up" | "fade" | "left" | "right" | "scale" | "blur" | "mask" | "draw" | "draw-center";

export function Reveal({
  children,
  delay = 0,
  className,
  variant = "up",
  as: Tag = "div",
}: {
  children?: React.ReactNode;
  delay?: number;
  className?: string;
  variant?: RevealVariant;
  as?: "div" | "section" | "li" | "article" | "span" | "p";
}) {
  return (
    <Tag
      data-reveal={variant === "up" ? "" : variant}
      className={className}
      style={delay ? { transitionDelay: `${delay}s` } : undefined}
    >
      {children}
    </Tag>
  );
}

/** Spread onto any element (e.g. inside client components) to make it reveal. */
export function revealProps(variant: RevealVariant = "up", delay = 0) {
  return {
    "data-reveal": variant === "up" ? "" : variant,
    style: delay ? { transitionDelay: `${delay}s` } : undefined,
  } as const;
}
