"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { AlertCircle, ChevronDown, ImagePlus, Loader2, Lock, Trash2 } from "lucide-react";
import { ShareButtons } from "@/components/site/ShareButtons";
import { PHOTO_SHARE_MAX, PHOTO_TITLE_MAX, RELATIONSHIPS } from "@/lib/constants";
import { resizeImage, xhrUpload } from "@/lib/image-client";

type Photo = { key: string; file: File; preview: string; width: number; height: number; title: string; date: string };
type ServerResponse = { ok: boolean; message?: string; fieldErrors?: Record<string, string> };

const ACCEPT = "image/jpeg,image/png,image/webp,image/heic,image/heif";

export function PhotoShareForm({ name }: { name: string }) {
  const ids = useId();
  const [startedAt] = useState(() => Date.now());
  const [contributor, setContributor] = useState({ contributorName: "", relationship: "", email: "" });
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [preparing, setPreparing] = useState(0);
  const [progress, setProgress] = useState<number | null>(null);
  const [done, setDone] = useState<number | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const errorRef = useRef<HTMLDivElement>(null);
  const doneRef = useRef<HTMLDivElement>(null);
  const photosRef = useRef(photos);
  photosRef.current = photos;

  useEffect(() => () => photosRef.current.forEach((p) => URL.revokeObjectURL(p.preview)), []);
  useEffect(() => {
    if (done !== null) doneRef.current?.focus();
  }, [done]);

  async function addFiles(list: FileList | null) {
    if (!list?.length) return;
    const room = PHOTO_SHARE_MAX - photos.length;
    const files = Array.from(list).filter((f) => f.type.startsWith("image/") || /\.(heic|heif)$/i.test(f.name));
    const skipped = Array.from(list).length - files.length;
    const accepted = files.slice(0, room);
    const notes: string[] = [];
    if (skipped) notes.push("Some files were not photographs and were skipped.");
    if (files.length > room) notes.push(`You can share up to ${PHOTO_SHARE_MAX} photographs at a time.`);
    setErrors((e) => ({ ...e, photos: notes.join(" ") }));
    setPreparing((n) => n + accepted.length);
    for (const file of accepted) {
      const { file: resized, width, height } = await resizeImage(file);
      setPreparing((n) => n - 1);
      if (!["image/jpeg", "image/png", "image/webp"].includes(resized.type) || resized.size > 4 * 1024 * 1024) {
        setErrors((e) => ({ ...e, photos: `${file.name} couldn't be prepared. Please choose a JPEG or PNG under 4 MB.` }));
        continue;
      }
      setPhotos((p) => [
        ...p,
        { key: crypto.randomUUID(), file: resized, preview: URL.createObjectURL(resized), width, height, title: "", date: "" },
      ]);
    }
    if (fileRef.current) fileRef.current.value = "";
  }

  function update(key: string, patch: Partial<Photo>) {
    setPhotos((p) => p.map((x) => (x.key === key ? { ...x, ...patch } : x)));
  }
  function remove(key: string) {
    setPhotos((p) => {
      const gone = p.find((x) => x.key === key);
      if (gone) URL.revokeObjectURL(gone.preview);
      return p.filter((x) => x.key !== key);
    });
  }

  function validate(): Record<string, string> {
    const e: Record<string, string> = {};
    if (contributor.contributorName.trim().length < 2) e.contributorName = "Please tell us your full name.";
    if (!contributor.relationship) e.relationship = "Please choose how you knew him.";
    if (contributor.email.trim() && !/^\S+@\S+\.\S+$/.test(contributor.email.trim()))
      e.email = "Please enter a valid email address, or leave it blank.";
    if (!photos.length) e.photos = "Please add at least one photograph.";
    photos.forEach((p, i) => {
      if (!p.title.trim()) e[`title-${i}`] = "Please give this photograph a title.";
    });
    return e;
  }

  async function onSubmit(ev: React.FormEvent) {
    ev.preventDefault();
    setServerError(null);
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) {
      const first = Object.keys(e)[0];
      document.getElementById(`${ids}-${first}`)?.focus();
      return;
    }
    const fd = new FormData();
    Object.entries(contributor).forEach(([k, v]) => fd.set(k, v));
    fd.set("website", (ev.currentTarget as HTMLFormElement).website?.value ?? "");
    fd.set("startedAt", String(startedAt));
    photos.forEach((p, i) => {
      fd.set(`photo-${i}`, p.file, p.file.name);
      fd.set(`title-${i}`, p.title);
      fd.set(`date-${i}`, p.date);
      if (p.width) fd.set(`width-${i}`, String(p.width));
      if (p.height) fd.set(`height-${i}`, String(p.height));
    });
    setProgress(0);
    try {
      const res = await xhrUpload<ServerResponse>("/api/photos", fd, { onProgress: setProgress });
      if (res.status === 201 && res.data?.ok) {
        setDone(photos.length);
        photos.forEach((p) => URL.revokeObjectURL(p.preview));
        setPhotos([]);
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      setErrors(res.data?.fieldErrors ?? {});
      setServerError(res.data?.message ?? "Something went wrong. Please try again.");
      errorRef.current?.focus();
    } catch {
      setServerError("We couldn't reach the website. Please check your connection and try again — your photographs are still here.");
      errorRef.current?.focus();
    } finally {
      setProgress(null);
    }
  }

  if (done !== null) {
    return (
      <div ref={doneRef} tabIndex={-1} role="status" className="paper border border-sand-deep px-6 py-14 text-center outline-none sm:px-14 sm:py-20">
        <span aria-hidden className="ornament mx-auto max-w-[8rem] text-[0.55rem]">◆</span>
        <h2 className="mt-8 text-4xl sm:text-5xl">Thank you.</h2>
        <p className="prose-memorial mx-auto mt-6 max-w-lg">
          {done === 1 ? "Your photograph has" : `Your ${done} photographs have`} been received. The family will look
          through {done === 1 ? "it" : "them"} with care, and once approved {done === 1 ? "it" : "they"} will appear in
          the gallery.
        </p>
        <div className="mt-10 flex flex-col justify-center gap-3 sm:flex-row">
          <button type="button" onClick={() => setDone(null)} className="btn btn-primary">Share more photographs</button>
          <Link href="/write-a-tribute" className="btn btn-outline">Write a tribute</Link>
        </div>
        <div className="mx-auto mt-12 max-w-md border-t border-sand pt-10">
          <p className="text-sm text-earth">Know someone with photographs of him? Invite them.</p>
          <ShareButtons name={name} path="/share-photos" variant="photos" className="mt-5 justify-center" />
        </div>
      </div>
    );
  }

  const busy = progress !== null;
  const err = (key: string) =>
    errors[key] ? (
      <p id={`${ids}-${key}-error`} role="alert" className="mt-2 flex items-center gap-1.5 text-sm text-[#8a3f2f]">
        <AlertCircle aria-hidden className="size-4 shrink-0" />
        {errors[key]}
      </p>
    ) : null;
  const a11y = (key: string) => ({
    id: `${ids}-${key}`,
    "aria-invalid": errors[key] ? true : undefined,
    "aria-describedby": errors[key] ? `${ids}-${key}-error` : undefined,
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-10" aria-busy={busy}>
      <div ref={errorRef} tabIndex={-1} aria-live="assertive" className="outline-none">
        {serverError && (
          <div role="alert" className="flex gap-3 rounded-md border border-[#c9a294] bg-[#f6e9e3] p-4 text-sm text-[#6e3324]">
            <AlertCircle aria-hidden className="mt-0.5 size-5 shrink-0" />
            <p>{serverError}</p>
          </div>
        )}
      </div>

      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Website
          <input type="text" name="website" tabIndex={-1} autoComplete="off" defaultValue="" />
        </label>
      </div>

      <fieldset className="space-y-6">
        <legend className="font-serif text-2xl text-charcoal">Your details</legend>
        <div className="grid gap-6 sm:grid-cols-2">
          <div>
            <label htmlFor={`${ids}-contributorName`} className="label">
              Your full name <span className="text-gold-deep">*</span>
            </label>
            <input
              {...a11y("contributorName")}
              className="field"
              autoComplete="name"
              maxLength={120}
              value={contributor.contributorName}
              onChange={(e) => setContributor({ ...contributor, contributorName: e.target.value })}
            />
            {err("contributorName")}
          </div>
          <div>
            <label htmlFor={`${ids}-relationship`} className="label">
              How you knew him <span className="text-gold-deep">*</span>
            </label>
            <div className="relative">
              <select
                {...a11y("relationship")}
                className="field appearance-none pr-10"
                value={contributor.relationship}
                onChange={(e) => setContributor({ ...contributor, relationship: e.target.value })}
              >
                <option value="" disabled>Choose one…</option>
                {RELATIONSHIPS.map((r) => (
                  <option key={r.value} value={r.value}>{r.label}</option>
                ))}
              </select>
              <ChevronDown aria-hidden className="pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 text-earth" />
            </div>
            {err("relationship")}
          </div>
        </div>
        <div className="sm:max-w-[calc(50%-0.75rem)]">
          <label htmlFor={`${ids}-email`} className="label">
            Email address <span className="font-normal text-mist">(optional)</span>
          </label>
          <input
            {...a11y("email")}
            type="email"
            inputMode="email"
            autoComplete="email"
            className="field"
            value={contributor.email}
            onChange={(e) => setContributor({ ...contributor, email: e.target.value })}
          />
          <p className="mt-2 flex items-center gap-1.5 text-xs text-mist">
            <Lock aria-hidden className="size-3.5" /> Private — only the family can see it.
          </p>
          {err("email")}
        </div>
      </fieldset>

      <fieldset className="space-y-5">
        <legend className="font-serif text-2xl text-charcoal">Your photographs</legend>
        <p className="text-sm text-earth">
          Add up to {PHOTO_SHARE_MAX} at a time, and give each one a title — who is in it, or the moment it remembers.
        </p>

        {photos.length > 0 && (
          <ul className="space-y-4">
            {photos.map((p, i) => (
              <li key={p.key} className="flex flex-col gap-4 rounded-md border border-sand-deep bg-paper p-3 sm:flex-row">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.preview} alt={`Photograph ${i + 1} preview`} className="aspect-[4/3] w-full rounded object-cover sm:aspect-square sm:w-32" />
                <div className="flex-1 space-y-3">
                  <div>
                    <label htmlFor={`${ids}-title-${i}`} className="label">
                      Title <span className="text-gold-deep">*</span>
                    </label>
                    <input
                      {...a11y(`title-${i}`)}
                      className="field font-serif text-lg"
                      placeholder="e.g. At the family reunion"
                      maxLength={PHOTO_TITLE_MAX}
                      value={p.title}
                      onChange={(e) => update(p.key, { title: e.target.value })}
                    />
                    {err(`title-${i}`)}
                  </div>
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                    <div className="flex-1">
                      <label htmlFor={`${ids}-date-${i}`} className="label">
                        When was it taken? <span className="font-normal text-mist">(optional)</span>
                      </label>
                      <input
                        {...a11y(`date-${i}`)}
                        className="field"
                        placeholder="e.g. 1998, or Christmas 2015"
                        maxLength={60}
                        value={p.date}
                        onChange={(e) => update(p.key, { date: e.target.value })}
                      />
                    </div>
                    <button type="button" onClick={() => remove(p.key)} className="btn btn-outline min-h-12 px-4">
                      <Trash2 aria-hidden className="size-4" />
                      Remove<span className="sr-only"> photograph {i + 1}</span>
                    </button>
                  </div>
                  {err(`date-${i}`)}
                  {err(`photo-${i}`)}
                </div>
              </li>
            ))}
          </ul>
        )}

        {photos.length < PHOTO_SHARE_MAX && (
          <label
            htmlFor={`${ids}-photos`}
            className="flex min-h-36 cursor-pointer flex-col items-center justify-center gap-2 rounded-md border border-dashed border-gold/60 bg-paper px-6 py-8 text-center transition-colors hover:bg-sand/30 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-gold-deep"
          >
            {preparing > 0 ? <Loader2 aria-hidden className="size-6 animate-spin text-gold-deep" /> : <ImagePlus aria-hidden className="size-6 text-gold-deep" />}
            <span className="font-medium text-charcoal">
              {preparing > 0 ? "Preparing photographs…" : photos.length ? "Add more photographs" : "Choose photographs"}
            </span>
            <span className="text-xs text-mist">JPEG, PNG or WebP. Large photos are resized automatically.</span>
            <input
              ref={fileRef}
              id={`${ids}-photos`}
              type="file"
              accept={ACCEPT}
              multiple
              className="sr-only"
              aria-describedby={errors.photos ? `${ids}-photos-error` : undefined}
              onChange={(e) => addFiles(e.target.files)}
            />
          </label>
        )}
        {err("photos")}
      </fieldset>

      <div className="rounded-md bg-sand/50 p-5 text-sm leading-relaxed text-earth">
        <p className="flex items-center gap-2 font-medium text-charcoal">
          <Lock aria-hidden className="size-4 text-gold-deep" />
          Your privacy
        </p>
        <p className="mt-2">
          The family looks at every photograph before it is added to the gallery. Approved photographs appear with
          their title and “Shared by” your name. Your email address is never shown publicly.
        </p>
      </div>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <button type="submit" disabled={busy || preparing > 0} className="btn btn-primary w-full sm:w-auto sm:min-w-56">
          {busy && <Loader2 aria-hidden className="size-4 animate-spin" />}
          {busy
            ? progress !== null && progress < 1
              ? `Uploading… ${Math.round(progress * 100)}%`
              : "Sending…"
            : photos.length > 1
              ? `Share ${photos.length} photographs`
              : "Share photograph"}
        </button>
        {busy && (
          <div role="progressbar" aria-label="Upload progress" aria-valuenow={Math.round((progress ?? 0) * 100)} aria-valuemin={0} aria-valuemax={100} className="h-1 flex-1 overflow-hidden rounded-full bg-sand">
            <div className="h-full bg-gold transition-[width]" style={{ width: `${Math.round((progress ?? 0) * 100)}%` }} />
          </div>
        )}
      </div>
    </form>
  );
}
