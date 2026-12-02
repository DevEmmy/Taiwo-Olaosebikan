"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Check, Trash2, Undo2, X } from "lucide-react";
import {
  approvePhotoSubmission,
  deletePhotoSubmission,
  setPhotoSubmissionStatus,
} from "@/app/admin/actions";
import { GALLERY_CATEGORIES, PHOTO_TITLE_MAX, relationshipLabel, type GalleryCategory } from "@/lib/constants";
import { ConfirmButton, Spinner, useAction } from "./ui";

export type PhotoSubmissionView = {
  id: string;
  contributorName: string;
  relationship: string;
  email: string | null;
  title: string;
  imageDate: string | null;
  status: "pending" | "approved" | "rejected";
  createdAt: string;
  imageUrl: string | null;
};

export function PhotoReviewCard({ photo }: { photo: PhotoSubmissionView }) {
  const router = useRouter();
  const { run, pending } = useAction();
  const [form, setForm] = useState({
    title: photo.title,
    imageDate: photo.imageDate ?? "",
    category: "other-memories" as GalleryCategory,
    credit: true,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const id = photo.id;
  const refresh = () => router.refresh();
  const approved = photo.status === "approved";

  return (
    <li className="flex flex-col overflow-hidden rounded-xl border border-sand-deep bg-paper sm:flex-row">
      <div className="relative aspect-[4/3] bg-sand sm:aspect-auto sm:w-64 sm:shrink-0">
        {photo.imageUrl ? (
          <a href={photo.imageUrl} target="_blank" rel="noopener noreferrer" className="absolute inset-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo.imageUrl} alt={photo.title} className="size-full object-cover" loading="lazy" />
            <span className="sr-only">Open full size</span>
          </a>
        ) : (
          <div className="absolute inset-0 grid place-items-center p-4 text-center text-xs text-mist">Preview unavailable</div>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-4 p-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="font-medium text-charcoal">
              {photo.contributorName}{" "}
              <span className="font-normal text-mist">· {relationshipLabel(photo.relationship)}</span>
            </p>
            <p className="text-xs text-mist">
              {new Date(photo.createdAt).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}
              {photo.email && <> · {photo.email}</>}
            </p>
          </div>
          <span
            className={`rounded-full px-2.5 py-0.5 text-[0.7rem] font-semibold tracking-wide uppercase ${
              photo.status === "pending"
                ? "bg-[#f3e3c3] text-[#6b4d16]"
                : approved
                  ? "bg-[#dcebdf] text-[#24543a]"
                  : "bg-[#eedcd6] text-[#6e3324]"
            }`}
          >
            {approved ? "In gallery" : photo.status}
          </span>
        </div>

        {approved ? (
          <div>
            <p className="font-serif text-xl">{photo.title}</p>
            {photo.imageDate && <p className="text-sm text-mist">{photo.imageDate}</p>}
            <Link href="/admin/gallery" className="mt-2 inline-block text-sm text-gold-deep hover:underline">
              Edit or reorder it on the Gallery page
            </Link>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor={`pt-${id}`} className="label">Title</label>
              <input id={`pt-${id}`} className="field min-h-10 py-2 font-serif text-lg" maxLength={PHOTO_TITLE_MAX} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              {errors.title && <p role="alert" className="mt-1 text-sm text-[#8a3f2f]">{errors.title}</p>}
            </div>
            <div>
              <label htmlFor={`pd-${id}`} className="label">Date</label>
              <input id={`pd-${id}`} className="field min-h-10 py-2 text-sm" placeholder="Optional" maxLength={60} value={form.imageDate} onChange={(e) => setForm({ ...form, imageDate: e.target.value })} />
            </div>
            <div>
              <label htmlFor={`pc-${id}`} className="label">Gallery category</label>
              <select id={`pc-${id}`} className="field min-h-10 py-2 text-sm" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as GalleryCategory })}>
                {GALLERY_CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select>
            </div>
            <label className="flex min-h-11 items-center gap-3 text-sm text-earth sm:col-span-2">
              <input type="checkbox" className="size-5 accent-[#7a6243]" checked={form.credit} onChange={(e) => setForm({ ...form, credit: e.target.checked })} />
              Show “Shared by {photo.contributorName}” in the gallery
            </label>
          </div>
        )}

        <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-sand pt-4">
          <Spinner show={pending} />
          {!approved && (
            <button
              type="button"
              disabled={pending}
              onClick={() =>
                run(() => approvePhotoSubmission({ id, ...form }), (r) => {
                  setErrors(!r.ok && r.fieldErrors ? r.fieldErrors : {});
                  if (r.ok) refresh();
                })
              }
              className="btn min-h-10 bg-[#2f6b48] px-4 py-1.5 text-sm text-white hover:bg-[#25573a]"
            >
              <Check aria-hidden className="size-4" /> Approve & add to gallery
            </button>
          )}
          {photo.status === "pending" && (
            <button type="button" disabled={pending} onClick={() => run(() => setPhotoSubmissionStatus(id, "rejected"), refresh)} className="btn btn-outline min-h-10 px-4 py-1.5 text-sm">
              <X aria-hidden className="size-4" /> Decline
            </button>
          )}
          {photo.status === "rejected" && (
            <button type="button" disabled={pending} onClick={() => run(() => setPhotoSubmissionStatus(id, "pending"), refresh)} className="btn btn-outline min-h-10 px-4 py-1.5 text-sm">
              <Undo2 aria-hidden className="size-4" /> Move to pending
            </button>
          )}
          <span className="flex-1" />
          <ConfirmButton
            disabled={pending}
            className="btn min-h-10 px-3 py-1.5 text-sm text-[#8a3f2f] hover:bg-[#f6e9e3]"
            title="Delete this submission?"
            description={approved ? "The submission record will be deleted. The photograph stays in the gallery." : "The photograph will be permanently deleted. This cannot be undone."}
            confirmLabel="Delete"
            destructive
            onConfirm={() => run(() => deletePhotoSubmission(id), refresh)}
          >
            <Trash2 aria-hidden className="size-4" /> Delete
          </ConfirmButton>
        </div>
      </div>
    </li>
  );
}
