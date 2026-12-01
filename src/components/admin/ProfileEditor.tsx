"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { setProfileImage, updateProfile } from "@/app/admin/actions";
import type { MemorialProfile } from "@/lib/types";
import { ImagePicker } from "./ImagePicker";
import { AdminField, Spinner, useAction, useUnsavedWarning } from "./ui";

type TextKey = Exclude<
  keyof MemorialProfile,
  "biography" | "heroImage" | "heroImageAlt" | "welcomeImage" | "welcomeImageAlt" | "updatedAt"
>;

const GROUPS: { title: string; note?: string; fields: { key: TextKey; label: string; long?: boolean; type?: string; hint?: string }[] }[] = [
  {
    title: "Identity and important dates",
    fields: [
      { key: "fullName", label: "Full name" },
      { key: "dateOfBirth", label: "Date of birth", type: "date" },
      { key: "dateOfPassing", label: "Date of passing", type: "date" },
      { key: "memorialTitle", label: "Memorial title" },
      { key: "tagline", label: "Tagline", hint: "Shown in the footer." },
    ],
  },
  {
    title: "Homepage — hero and welcome",
    fields: [
      { key: "introduction", label: "Introductory message (hero)", long: true },
      { key: "welcomeHeading", label: "Welcome heading" },
      { key: "welcomeMessage", label: "Welcome message", long: true, hint: "Leave a blank line between paragraphs." },
    ],
  },
  {
    title: "Homepage — story, legacy and invitation",
    fields: [
      { key: "storyHeading", label: "His Story heading" },
      { key: "storyPreview", label: "His Story introduction", long: true },
      { key: "legacyHeading", label: "Legacy heading" },
      { key: "legacyIntro", label: "Legacy introduction", long: true },
      { key: "tributeCtaHeading", label: "Tribute invitation heading" },
      { key: "tributeCtaMessage", label: "Tribute invitation message", long: true },
    ],
  },
];

export function ProfileEditor({ profile }: { profile: MemorialProfile }) {
  const router = useRouter();
  const { run, pending } = useAction();
  const initial = Object.fromEntries(GROUPS.flatMap((g) => g.fields.map((f) => [f.key, profile[f.key] ?? ""]))) as Record<TextKey, string>;
  const [form, setForm] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const dirty = (Object.keys(form) as TextKey[]).some((k) => form[k] !== initial[k]);
  useUnsavedWarning(dirty);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        run(() => updateProfile(form), (r) => {
          setErrors(!r.ok && r.fieldErrors ? r.fieldErrors : {});
          if (r.ok) router.refresh();
        });
      }}
      className="space-y-8"
    >
      {GROUPS.map((g) => (
        <fieldset key={g.title} className="rounded-xl border border-sand-deep bg-paper p-5 sm:p-6">
          <legend className="px-2 font-serif text-2xl">{g.title}</legend>
          <div className="mt-2 grid gap-5 sm:grid-cols-2">
            {g.fields.map((f) => (
              <div key={f.key} className={f.long ? "sm:col-span-2" : ""}>
                <AdminField label={f.label} htmlFor={f.key} hint={f.hint} error={errors[f.key]}>
                  {f.long ? (
                    <textarea id={f.key} rows={f.key === "welcomeMessage" ? 9 : 4} className="field leading-relaxed" value={form[f.key]} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })} />
                  ) : (
                    <input id={f.key} type={f.type ?? "text"} className="field" value={form[f.key]} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })} />
                  )}
                </AdminField>
              </div>
            ))}
          </div>
        </fieldset>
      ))}
      <div className="sticky bottom-4 z-10 flex items-center gap-3 rounded-xl border border-sand-deep bg-paper/95 p-3 shadow-sm backdrop-blur">
        <button type="submit" disabled={!dirty || pending} className="btn btn-primary">
          <Spinner show={pending} /> Save content
        </button>
        <span className="text-sm text-mist">{dirty ? "You have unsaved changes." : "All changes saved."}</span>
      </div>
    </form>
  );
}

export function ProfileImages({ profile }: { profile: MemorialProfile }) {
  return (
    <div className="grid gap-6 sm:grid-cols-2">
      <ImageSlot field="hero" title="Hero portrait" note="The main portrait on the homepage, also used for WhatsApp and social previews." url={profile.heroImage} alt={profile.heroImageAlt} aspect="aspect-[4/5]" />
      <ImageSlot field="welcome" title="Welcome photograph" note="Shown beside the welcome message." url={profile.welcomeImage} alt={profile.welcomeImageAlt} aspect="aspect-[4/5]" />
    </div>
  );
}

function ImageSlot({ field, title, note, url, alt, aspect }: { field: "hero" | "welcome"; title: string; note: string; url: string | null; alt: string | null; aspect: string }) {
  const router = useRouter();
  const { run, pending } = useAction();
  const [altText, setAltText] = useState(alt ?? "");
  const save = (nextUrl: string | null, nextAlt = altText) =>
    run(() => setProfileImage({ field, url: nextUrl ?? "", alt: nextAlt }), () => router.refresh());

  return (
    <div className="rounded-xl border border-sand-deep bg-paper p-5">
      <h3 className="text-xl">{title}</h3>
      <p className="mt-1 mb-4 text-xs text-mist">{note}</p>
      <div className="max-w-[16rem]">
        <ImagePicker value={url} folder="portraits" label="photo" aspect={aspect} disabled={pending} onChange={(u) => save(u)} />
      </div>
      {url && (
        <div className="mt-4 flex gap-2">
          <label htmlFor={`${field}-alt`} className="sr-only">Description</label>
          <input id={`${field}-alt`} className="field min-h-10 py-2 text-sm" placeholder="Describe the photo (for screen readers)" value={altText} onChange={(e) => setAltText(e.target.value)} maxLength={300} />
          <button type="button" onClick={() => save(url)} disabled={pending || altText === (alt ?? "")} className="btn btn-outline min-h-10 shrink-0 py-1.5 text-sm">
            <Spinner show={pending} /> Save
          </button>
        </div>
      )}
    </div>
  );
}
