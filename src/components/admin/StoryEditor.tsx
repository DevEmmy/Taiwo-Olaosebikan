"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowDown, ArrowUp } from "lucide-react";
import { reorderRows, updateBiographyIntro, updateBiographySection } from "@/app/admin/actions";
import type { BiographySection } from "@/lib/types";
import { ImagePicker } from "./ImagePicker";
import { AdminField, PlaceholderBadge, Spinner, useAction, useUnsavedWarning } from "./ui";

export function BiographyIntroEditor({ value }: { value: string | null }) {
  const router = useRouter();
  const { run, pending } = useAction();
  const [text, setText] = useState(value ?? "");
  const dirty = text !== (value ?? "");
  useUnsavedWarning(dirty);
  return (
    <div className="rounded-xl border border-sand-deep bg-paper p-5 sm:p-6">
      <AdminField
        label="Opening words (optional)"
        htmlFor="bio-intro"
        hint="Shown at the top of the His Story page. If empty, the His Story introduction from Memorial content is used."
      >
        <textarea id="bio-intro" rows={5} className="field leading-relaxed" value={text} onChange={(e) => setText(e.target.value)} />
      </AdminField>
      <button type="button" disabled={!dirty || pending} onClick={() => run(() => updateBiographyIntro(text), () => router.refresh())} className="btn btn-primary mt-4">
        <Spinner show={pending} /> Save
      </button>
    </div>
  );
}

export function StoryEditor({ sections }: { sections: BiographySection[] }) {
  const [order, setOrder] = useState(sections);
  const reorder = useAction();
  function move(i: number, dir: -1 | 1) {
    const next = [...order];
    const j = i + dir;
    if (j < 0 || j >= next.length) return;
    [next[i], next[j]] = [next[j], next[i]];
    setOrder(next);
    reorder.run(() => reorderRows("biography_sections", next.map((s) => s.id)));
  }
  return (
    <ol className="space-y-6">
      {order.map((s, i) => (
        <li key={s.id}>
          <SectionForm section={s} index={i} total={order.length} onMove={move} />
        </li>
      ))}
    </ol>
  );
}

function SectionForm({ section, index, total, onMove }: { section: BiographySection; index: number; total: number; onMove: (i: number, d: -1 | 1) => void }) {
  const router = useRouter();
  const { run, pending } = useAction();
  const [form, setForm] = useState({
    title: section.title,
    body: section.body,
    imageUrl: section.imageUrl,
    imageAlt: section.imageAlt ?? "",
    isPlaceholder: section.isPlaceholder,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const dirty =
    form.title !== section.title ||
    form.body !== section.body ||
    form.imageUrl !== section.imageUrl ||
    form.imageAlt !== (section.imageAlt ?? "") ||
    form.isPlaceholder !== section.isPlaceholder;
  useUnsavedWarning(dirty);

  return (
    <form
      id={section.slug}
      onSubmit={(e) => {
        e.preventDefault();
        run(
          () => updateBiographySection({ id: section.id, ...form, imageUrl: form.imageUrl ?? "" }),
          (r) => {
            setErrors(!r.ok && r.fieldErrors ? r.fieldErrors : {});
            if (r.ok) router.refresh();
          },
        );
      }}
      className={`scroll-mt-24 rounded-xl border bg-paper p-5 sm:p-6 ${form.isPlaceholder ? "border-[#e4cf9f]" : "border-sand-deep"}`}
    >
      <div className="mb-4 flex items-center gap-3">
        <span className="font-serif text-lg text-gold-deep">Chapter {index + 1}</span>
        <PlaceholderBadge show={form.isPlaceholder} />
        <span className="flex-1" />
        <button type="button" onClick={() => onMove(index, -1)} disabled={index === 0} className="grid size-10 place-items-center rounded-lg hover:bg-sand/70 disabled:opacity-30">
          <ArrowUp aria-hidden className="size-4" /><span className="sr-only">Move chapter up</span>
        </button>
        <button type="button" onClick={() => onMove(index, 1)} disabled={index === total - 1} className="grid size-10 place-items-center rounded-lg hover:bg-sand/70 disabled:opacity-30">
          <ArrowDown aria-hidden className="size-4" /><span className="sr-only">Move chapter down</span>
        </button>
      </div>
      <div className="grid gap-6 lg:grid-cols-[1fr_15rem]">
        <div className="space-y-4">
          <AdminField label="Chapter title" htmlFor={`t-${section.id}`} error={errors.title}>
            <input id={`t-${section.id}`} className="field font-serif text-lg" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} maxLength={160} />
          </AdminField>
          <AdminField
            label="Story"
            htmlFor={`b-${section.id}`}
            error={errors.body}
            hint={form.isPlaceholder ? "While marked as placeholder, visitors see this as a gentle prompt, not as his biography." : "Leave a blank line between paragraphs."}
          >
            <textarea
              id={`b-${section.id}`}
              rows={9}
              className="field leading-relaxed"
              value={form.body}
              onChange={(e) => setForm({ ...form, body: e.target.value, isPlaceholder: form.isPlaceholder && e.target.value === section.body })}
            />
          </AdminField>
          <label className="flex min-h-11 items-center gap-3 text-sm text-earth">
            <input type="checkbox" className="size-5 accent-[#7a6243]" checked={form.isPlaceholder} onChange={(e) => setForm({ ...form, isPlaceholder: e.target.checked })} />
            Still a placeholder (not yet his real story)
          </label>
        </div>
        <div>
          <p className="label">Photograph</p>
          <ImagePicker value={form.imageUrl} folder="story" label="photo" onChange={(u) => setForm({ ...form, imageUrl: u })} />
          {form.imageUrl && (
            <input aria-label="Photo description" className="field mt-3 min-h-10 py-2 text-sm" placeholder="Describe the photo" value={form.imageAlt} onChange={(e) => setForm({ ...form, imageAlt: e.target.value })} maxLength={300} />
          )}
        </div>
      </div>
      <div className="mt-5 flex items-center gap-3 border-t border-sand pt-4">
        <button type="submit" disabled={!dirty || pending} className="btn btn-primary">
          <Spinner show={pending} /> Save chapter
        </button>
        {dirty && <span className="text-sm text-mist">Unsaved changes</span>}
      </div>
    </form>
  );
}
