"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Crop, ImagePlus, Loader2, Trash2 } from "lucide-react";
import { removeTributePhoto, setTributePhoto, updateTribute } from "@/app/admin/actions";
import { uploadAdminImage } from "@/lib/admin-upload";
import type { PhotoEdit } from "@/lib/image-edit";
import { PhotoAdjuster } from "./PhotoAdjuster";
import { RELATIONSHIPS, TRIBUTE_LIMITS as L } from "@/lib/constants";
import type { AdminTribute } from "@/lib/types";
import { useRef } from "react";
import { AdminField, ConfirmButton, Spinner, useAction, useToast, useUnsavedWarning } from "./ui";

export function TributeEditor({ tribute }: { tribute: AdminTribute }) {
  const router = useRouter();
  const { run, pending } = useAction();
  const [form, setForm] = useState({
    contributorName: tribute.contributorName,
    relationship: tribute.relationship,
    title: tribute.title ?? "",
    message: tribute.message,
    location: tribute.location ?? "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const dirty =
    form.contributorName !== tribute.contributorName ||
    form.relationship !== tribute.relationship ||
    form.title !== (tribute.title ?? "") ||
    form.message !== tribute.message ||
    form.location !== (tribute.location ?? "");
  useUnsavedWarning(dirty);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  function save(e: React.FormEvent) {
    e.preventDefault();
    run(
      () => updateTribute({ id: tribute.id, ...form }),
      (r) => {
        setErrors(!r.ok && r.fieldErrors ? r.fieldErrors : {});
        if (r.ok) router.refresh();
      },
    );
  }

  return (
    <form onSubmit={save} className="grid gap-8 lg:grid-cols-[1fr_18rem]">
      <div className="space-y-6">
        <div className="grid gap-5 sm:grid-cols-2">
          <AdminField label="Contributor name" htmlFor="name" error={errors.contributorName}>
            <input id="name" className="field" value={form.contributorName} onChange={set("contributorName")} maxLength={L.nameMax} />
          </AdminField>
          <AdminField label="Relationship" htmlFor="rel" error={errors.relationship}>
            <select id="rel" className="field" value={form.relationship} onChange={set("relationship")}>
              {RELATIONSHIPS.map((r) => (
                <option key={r.value} value={r.value}>{r.label}</option>
              ))}
            </select>
          </AdminField>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <AdminField label="Title" htmlFor="title" error={errors.title}>
            <input id="title" className="field font-serif text-lg" value={form.title} onChange={set("title")} maxLength={L.titleMax} />
          </AdminField>
          <AdminField label="Location" htmlFor="loc" error={errors.location}>
            <input id="loc" className="field" value={form.location} onChange={set("location")} maxLength={L.locationMax} />
          </AdminField>
        </div>
        <AdminField label={`Tribute (${form.message.length.toLocaleString()} / ${L.messageMax.toLocaleString()})`} htmlFor="msg" error={errors.message}>
          <textarea id="msg" rows={16} className="field font-serif text-lg leading-relaxed" value={form.message} onChange={set("message")} />
        </AdminField>
        <div className="flex items-center gap-3">
          <button type="submit" disabled={pending || !dirty} className="btn btn-primary">
            <Spinner show={pending} /> Save changes
          </button>
          {dirty && <span className="text-sm text-mist">Unsaved changes</span>}
        </div>
      </div>
      <TributePhoto tribute={tribute} />
    </form>
  );
}

/** Attach, replace or remove the photograph shown with a tribute. */
function TributePhoto({ tribute }: { tribute: AdminTribute }) {
  const router = useRouter();
  const toast = useToast();
  const { run, pending } = useAction();
  const input = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [editing, setEditing] = useState<File | string | null>(null);

  async function pick(file: File | string, edit: PhotoEdit) {
    setEditing(null);
    setProgress(0);
    try {
      const up = await uploadAdminImage(file, "tributes", setProgress, edit);
      run(() => setTributePhoto(tribute.id, up.url), () => router.refresh());
    } catch (e) {
      toast("error", e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setProgress(null);
      if (input.current) input.current.value = "";
    }
  }

  const busy = pending || progress !== null;
  return (
    <aside>
      <p className="label">Photograph</p>
      <div className="relative overflow-hidden rounded-lg border border-sand-deep bg-sand">
        {tribute.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={tribute.imageUrl} alt={`Shown with the tribute from ${tribute.contributorName}`} className="w-full object-contain" />
        ) : (
          <p className="p-6 text-center text-sm text-mist">No photograph attached.</p>
        )}
        {progress !== null && (
          <div className="absolute inset-0 grid place-items-center bg-charcoal/50 text-sm text-ivory">
            <span className="flex items-center gap-2">
              <Loader2 aria-hidden className="size-4 animate-spin" /> Uploading {Math.round(progress * 100)}%
            </span>
          </div>
        )}
      </div>
      <p className="mt-2 text-xs text-mist">Shown with the tribute once it is approved.</p>
      <div className="mt-3 flex flex-col gap-2">
        <button type="button" disabled={busy} onClick={() => input.current?.click()} className="btn btn-outline min-h-10 w-full py-1.5 text-sm">
          {busy ? <Loader2 aria-hidden className="size-4 animate-spin" /> : <ImagePlus aria-hidden className="size-4" />}
          {tribute.imageUrl ? "Replace photograph" : "Attach photograph"}
        </button>
        {tribute.imageUrl && (
          <button type="button" disabled={busy} onClick={() => setEditing(tribute.imageUrl)} className="btn btn-outline min-h-10 w-full py-1.5 text-sm">
            <Crop aria-hidden className="size-4" /> Rotate & crop
          </button>
        )}
        {tribute.imageUrl && (
          <ConfirmButton
            disabled={busy}
            className="btn min-h-10 w-full py-1.5 text-sm text-[#8a3f2f] hover:bg-[#f6e9e3]"
            title="Remove this photograph?"
            description="The photograph will be deleted. The written tribute stays."
            confirmLabel="Remove photograph"
            destructive
            onConfirm={() => run(() => removeTributePhoto(tribute.id), () => router.refresh())}
          >
            <Trash2 aria-hidden className="size-4" /> Remove photograph
          </ConfirmButton>
        )}
        <input
          ref={input}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
          className="sr-only"
          tabIndex={-1}
          aria-hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) setEditing(f);
          }}
        />
      </div>
      {editing && (
        <PhotoAdjuster
          source={editing}
          title={typeof editing === "string" ? "Rotate & crop" : "Adjust before attaching"}
          applyLabel={typeof editing === "string" ? "Save changes" : "Attach"}
          onCancel={() => {
            setEditing(null);
            if (input.current) input.current.value = "";
          }}
          onApply={(edit) => pick(editing, edit)}
        />
      )}
    </aside>
  );
}
