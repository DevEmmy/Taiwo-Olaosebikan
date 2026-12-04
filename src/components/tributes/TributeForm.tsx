"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, ChevronDown, ImagePlus, Loader2, Lock, Trash2 } from "lucide-react";
import { ShareButtons } from "@/components/site/ShareButtons";
import { RELATIONSHIPS, TRIBUTE_LIMITS as L } from "@/lib/constants";
import { resizeImage, xhrUpload } from "@/lib/image-client";
import { track } from "@/lib/analytics";
import { tributeSchema, type TributeData, type TributeInput } from "@/lib/validation";

type ServerResponse = { ok: boolean; message?: string; fieldErrors?: Record<string, string> };

const ACCEPT = "image/jpeg,image/png,image/webp,image/heic,image/heif";

export function TributeForm({ name, allowPhoto = true }: { name: string; allowPhoto?: boolean }) {
  const firstName = name.split(" ")[0];
  const [startedAt] = useState(() => Date.now());
  const [photo, setPhoto] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [preparing, setPreparing] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const errorRef = useRef<HTMLDivElement>(null);
  const doneRef = useRef<HTMLDivElement>(null);
  const ids = useId();

  const {
    register,
    handleSubmit,
    watch,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<TributeInput, unknown, TributeData>({
    resolver: zodResolver(tributeSchema),
    mode: "onTouched",
    defaultValues: { contributorName: "", relationship: "" as TributeInput["relationship"], email: "", title: "", message: "", location: "" },
  });
  const messageLength = (watch("message") ?? "").length;
  const startedTracked = useRef(false);
  useEffect(() => {
    if (messageLength > 0 && !startedTracked.current) {
      startedTracked.current = true;
      track("tribute_started");
    }
  }, [messageLength]);

  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  useEffect(() => {
    if (done) doneRef.current?.focus();
  }, [done]);

  async function onPhoto(file: File | undefined) {
    setPhotoError(null);
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setPhotoError("Please choose a photograph (JPEG, PNG or WebP).");
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      setPhotoError("That file is very large. Please choose a photograph under 25 MB.");
      return;
    }
    setPreparing(true);
    const { file: resized } = await resizeImage(file);
    setPreparing(false);
    if (!["image/jpeg", "image/png", "image/webp"].includes(resized.type)) {
      setPhotoError("This photo format isn't supported by your browser. Please choose a JPEG or PNG.");
      return;
    }
    if (resized.size > 4 * 1024 * 1024) {
      setPhotoError("That photograph is still too large after resizing. Please choose a smaller one.");
      return;
    }
    if (preview) URL.revokeObjectURL(preview);
    setPhoto(resized);
    setPreview(URL.createObjectURL(resized));
  }

  function removePhoto() {
    if (preview) URL.revokeObjectURL(preview);
    setPhoto(null);
    setPreview(null);
    if (fileRef.current) fileRef.current.value = "";
  }

  async function onSubmit(_data: TributeData, event?: React.BaseSyntheticEvent) {
    setServerError(null);
    const formEl = event?.target as HTMLFormElement | undefined;
    const fd = new FormData(formEl);
    fd.delete("photo");
    if (photo) fd.set("photo", photo, photo.name);
    fd.set("startedAt", String(startedAt));
    setProgress(0);
    try {
      const res = await xhrUpload<ServerResponse>("/api/tributes", fd, {
        onProgress: (f) => setProgress(f),
      });
      if (res.status === 201 && res.data?.ok) {
        setDone(true);
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      const fe = res.data?.fieldErrors ?? {};
      for (const [k, v] of Object.entries(fe)) {
        if (k === "photo") setPhotoError(v);
        else setError(k as keyof TributeInput, { message: v });
      }
      setServerError(res.data?.message ?? "Something went wrong. Please try again.");
      errorRef.current?.focus();
    } catch {
      setServerError("We couldn't reach the website. Please check your connection and try again — your words are still here.");
      errorRef.current?.focus();
    } finally {
      setProgress(null);
    }
  }

  if (done) {
    return (
      <div ref={doneRef} tabIndex={-1} className="paper border border-sand-deep px-6 py-14 text-center outline-none sm:px-14 sm:py-20" role="status">
        <span aria-hidden className="ornament mx-auto max-w-[8rem] text-[0.55rem]">◆</span>
        <h2 className="mt-8 text-4xl sm:text-5xl">Thank you.</h2>
        <p className="prose-memorial mx-auto mt-6 max-w-lg">
          Your tribute has been received with gratitude. The family will read it with care, and once it has been
          reviewed it will take its place among the memories of {firstName}’s life.
        </p>
        <p className="mt-6 font-serif text-xl italic text-gold-deep">Thank you for being part of his story.</p>
        <div className="mx-auto mt-12 max-w-md border-t border-sand pt-10">
          <p className="text-sm text-earth">Know someone else who would like to share a memory?</p>
          <ShareButtons name={name} className="mt-5 justify-center" />
        </div>
        <div className="mt-10 flex flex-col justify-center gap-3 sm:flex-row">
          <Link href="/share-photos" className="btn btn-primary">Share photographs</Link>
          <Link href="/tributes" className="btn btn-outline">Read tributes</Link>
          <Link href="/" className="btn btn-outline">Return home</Link>
        </div>
      </div>
    );
  }

  const busy = isSubmitting || progress !== null;
  const fieldError = (key: keyof TributeInput) =>
    errors[key]?.message ? (
      <p id={`${ids}-${key}-error`} className="mt-2 flex items-center gap-1.5 text-sm text-[#8a3f2f]">
        <AlertCircle aria-hidden className="size-4 shrink-0" />
        {String(errors[key]?.message)}
      </p>
    ) : null;
  const a11y = (key: keyof TributeInput, hint?: string) => ({
    id: `${ids}-${key}`,
    "aria-invalid": errors[key] ? true : undefined,
    "aria-describedby": [errors[key] ? `${ids}-${key}-error` : null, hint].filter(Boolean).join(" ") || undefined,
  });

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-8" aria-busy={busy}>
      <div ref={errorRef} tabIndex={-1} aria-live="assertive" className="outline-none">
        {serverError && (
          <div role="alert" className="flex gap-3 rounded-md border border-[#c9a294] bg-[#f6e9e3] p-4 text-sm text-[#6e3324]">
            <AlertCircle aria-hidden className="mt-0.5 size-5 shrink-0" />
            <p>{serverError}</p>
          </div>
        )}
      </div>

      {/* Honeypot: hidden from people and assistive technology. */}
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Website
          <input type="text" name="website" tabIndex={-1} autoComplete="off" defaultValue="" />
        </label>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <label htmlFor={`${ids}-contributorName`} className="label">
            Your full name <span className="text-gold-deep">*</span>
          </label>
          <input
            {...register("contributorName")}
            {...a11y("contributorName")}
            className="field"
            autoComplete="name"
            maxLength={L.nameMax}
          />
          {fieldError("contributorName")}
        </div>
        <div>
          <label htmlFor={`${ids}-relationship`} className="label">
            How you knew him <span className="text-gold-deep">*</span>
          </label>
          <div className="relative">
            <select {...register("relationship")} {...a11y("relationship")} className="field appearance-none pr-10">
              <option value="" disabled>
                Choose one…
              </option>
              {RELATIONSHIPS.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </select>
            <ChevronDown aria-hidden className="pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 text-earth" />
          </div>
          {fieldError("relationship")}
        </div>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <label htmlFor={`${ids}-email`} className="label">
            Email address <span className="font-normal text-mist">(optional)</span>
          </label>
          <input
            {...register("email")}
            {...a11y("email", `${ids}-email-hint`)}
            type="email"
            inputMode="email"
            autoComplete="email"
            className="field"
          />
          <p id={`${ids}-email-hint`} className="mt-2 flex items-center gap-1.5 text-xs text-mist">
            <Lock aria-hidden className="size-3.5" /> Private — only the family can see it.
          </p>
          {fieldError("email")}
        </div>
        <div>
          <label htmlFor={`${ids}-location`} className="label">
            Where you are writing from <span className="font-normal text-mist">(optional)</span>
          </label>
          <input
            {...register("location")}
            {...a11y("location")}
            className="field"
            placeholder="e.g. Lagos, Nigeria"
            autoComplete="address-level2"
            maxLength={L.locationMax}
          />
          {fieldError("location")}
        </div>
      </div>

      <div>
        <label htmlFor={`${ids}-title`} className="label">
          A title for your tribute <span className="font-normal text-mist">(optional)</span>
        </label>
        <input
          {...register("title")}
          {...a11y("title")}
          className="field font-serif text-xl"
          placeholder="e.g. The day he taught me to…"
          maxLength={L.titleMax}
        />
        {fieldError("title")}
      </div>

      <div>
        <div className="flex items-baseline justify-between gap-4">
          <label htmlFor={`${ids}-message`} className="label">
            Your tribute <span className="text-gold-deep">*</span>
          </label>
          <span
            id={`${ids}-counter`}
            className={`text-xs tabular-nums ${messageLength > L.messageMax ? "text-[#8a3f2f]" : "text-mist"}`}
          >
            {messageLength.toLocaleString()} / {L.messageMax.toLocaleString()}
          </span>
        </div>
        <textarea
          {...register("message")}
          {...a11y("message", `${ids}-counter`)}
          rows={12}
          className="field min-h-[18rem] resize-y font-serif text-[1.2rem] leading-relaxed"
          placeholder={`Share a memory, a story, or what ${firstName} meant to you…`}
        />
        {fieldError("message")}
      </div>

      {allowPhoto && (
      <div>
        <p className="label" id={`${ids}-photo-label`}>
          A photograph <span className="font-normal text-mist">(optional)</span>
        </p>
        {preview ? (
          <div className="flex items-center gap-5 rounded-md border border-sand-deep bg-paper p-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={preview} alt="Preview of the photograph you chose" className="size-24 rounded object-cover sm:size-28" />
            <div className="min-w-0 flex-1 text-sm">
              <p className="truncate text-charcoal">{photo?.name}</p>
              <p className="text-mist">{photo ? `${(photo.size / 1024 / 1024).toFixed(1)} MB` : ""}</p>
            </div>
            <button type="button" onClick={removePhoto} className="btn btn-outline min-h-11 px-4">
              <Trash2 aria-hidden className="size-4" />
              Remove
            </button>
          </div>
        ) : (
          <label
            htmlFor={`${ids}-photo`}
            className="flex min-h-32 cursor-pointer flex-col items-center justify-center gap-2 rounded-md border border-dashed border-gold/60 bg-paper px-6 py-8 text-center transition-colors hover:bg-sand/30 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-gold-deep"
          >
            {preparing ? (
              <Loader2 aria-hidden className="size-6 animate-spin text-gold-deep" />
            ) : (
              <ImagePlus aria-hidden className="size-6 text-gold-deep" />
            )}
            <span className="font-medium text-charcoal">{preparing ? "Preparing photograph…" : "Add a photograph of him or of you together"}</span>
            <span className="text-xs text-mist">JPEG, PNG or WebP. Large photos are resized automatically.</span>
            <input
              ref={fileRef}
              id={`${ids}-photo`}
              type="file"
              name="photo"
              accept={ACCEPT}
              className="sr-only"
              aria-labelledby={`${ids}-photo-label`}
              aria-describedby={photoError ? `${ids}-photo-error` : undefined}
              onChange={(e) => onPhoto(e.target.files?.[0])}
            />
          </label>
        )}
        {photoError && (
          <p id={`${ids}-photo-error`} role="alert" className="mt-2 flex items-center gap-1.5 text-sm text-[#8a3f2f]">
            <AlertCircle aria-hidden className="size-4 shrink-0" />
            {photoError}
          </p>
        )}
      </div>
      )}

      <div className="rounded-md bg-sand/50 p-5 text-sm leading-relaxed text-earth">
        <p className="flex items-center gap-2 font-medium text-charcoal">
          <Lock aria-hidden className="size-4 text-gold-deep" />
          Your privacy
        </p>
        <p className="mt-2">
          Every tribute is read by the family before it is published. Your name, relationship, location, title,
          message{allowPhoto ? " and photograph" : ""} may appear on this memorial once approved. Your email address is never shown
          publicly and is used only if the family needs to contact you about your tribute.
        </p>
      </div>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <button type="submit" disabled={busy || preparing} className="btn btn-primary w-full sm:w-auto sm:min-w-56">
          {busy && <Loader2 aria-hidden className="size-4 animate-spin" />}
          {busy ? (progress !== null && progress < 1 && photo ? `Uploading… ${Math.round(progress * 100)}%` : "Sending…") : "Submit Tribute"}
        </button>
        {progress !== null && photo && (
          <div
            role="progressbar"
            aria-label="Upload progress"
            aria-valuenow={Math.round(progress * 100)}
            aria-valuemin={0}
            aria-valuemax={100}
            className="h-1 flex-1 overflow-hidden rounded-full bg-sand"
          >
            <div className="h-full bg-gold transition-[width]" style={{ width: `${Math.round(progress * 100)}%` }} />
          </div>
        )}
      </div>
    </form>
  );
}
