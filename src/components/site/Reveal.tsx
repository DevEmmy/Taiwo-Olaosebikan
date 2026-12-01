/**
 * Gentle fade-and-rise as content scrolls into view.
 *
 * Content is visible by default (no JavaScript, crawlers, link previews,
 * reduced motion). Only once `RevealObserver` has run is it hidden and then
 * revealed as it enters the viewport. See `.js-reveal` rules in globals.css.
 */
export function Reveal({
  children,
  delay = 0,
  className,
  as: Tag = "div",
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
  as?: "div" | "section" | "li" | "article";
}) {
  return (
    <Tag data-reveal="" className={className} style={delay ? { transitionDelay: `${delay}s` } : undefined}>
      {children}
    </Tag>
  );
}
