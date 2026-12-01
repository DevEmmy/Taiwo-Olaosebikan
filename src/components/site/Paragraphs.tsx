/** Renders plain text with blank-line paragraphs. Text is escaped by React — never parsed as HTML. */
export function Paragraphs({ text, className = "" }: { text: string; className?: string }) {
  const parts = text.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  return (
    <div className={className}>
      {parts.map((p, i) => (
        <p key={i} className="whitespace-pre-line">
          {p}
        </p>
      ))}
    </div>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  align = "left",
  className = "",
  as: Tag = "h2",
}: {
  eyebrow?: string;
  title: string;
  align?: "left" | "center";
  className?: string;
  as?: "h1" | "h2";
}) {
  return (
    <div className={`${align === "center" ? "mx-auto text-center" : ""} ${className}`}>
      {eyebrow && <p className="eyebrow">{eyebrow}</p>}
      <Tag
        className={`mt-4 text-[2.25rem] leading-[1.08] sm:text-5xl lg:text-[3.5rem] ${
          align === "center" ? "mx-auto max-w-3xl" : "max-w-2xl"
        }`}
      >
        {title}
      </Tag>
    </div>
  );
}
