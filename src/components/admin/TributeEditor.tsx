"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Trash2 } from "lucide-react";
import { removeTributePhoto, updateTribute } from "@/app/admin/actions";
import { RELATIONSHIPS, TRIBUTE_LIMITS as L } from "@/lib/constants";
import type { AdminTribute } from "@/lib/types";
import { AdminField, ConfirmButton, Spinner, useAction, useUnsavedWarning } from "./ui";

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
      <aside>
        <p className="label">Photograph</p>
        {tribute.imageUrl ? (
          <div className="space-y-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={tribute.imageUrl} alt={`Attached by ${tribute.contributorName}`} className="w-full rounded-lg border border-sand-deep bg-sand object-contain" />
            <ConfirmButton
              className="btn btn-outline min-h-10 w-full py-1.5 text-sm"
              title="Remove this photograph?"
              description="The photograph will be deleted. The written tribute stays."
              confirmLabel="Remove photograph"
              destructive
              onConfirm={() => run(() => removeTributePhoto(tribute.id), () => router.refresh())}
            >
              <Trash2 aria-hidden className="size-4" /> Remove photograph
            </ConfirmButton>
          </div>
        ) : (
          <p className="rounded-lg border border-dashed border-sand-deep p-6 text-center text-sm text-mist">No photograph attached.</p>
        )}
      </aside>
    </form>
  );
}
