"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2, X } from "lucide-react";
import {
  deleteLegacyItem,
  deleteMilestone,
  reorderRows,
  saveLegacyItem,
  saveMilestone,
} from "@/app/admin/actions";
import type { LegacyItem, TimelineMilestone } from "@/lib/types";
import { ImagePicker } from "./ImagePicker";
import { AdminField, ConfirmButton, PlaceholderBadge, Spinner, useAction } from "./ui";

function useOrderedList<T extends { id: string }>(items: T[], table: "timeline_milestones" | "legacy_items") {
  const [order, setOrder] = useState(items);
  useEffect(() => setOrder(items), [items]);
  const { run, pending } = useAction();
  const move = (i: number, dir: -1 | 1) => {
    const next = [...order];
    const j = i + dir;
    if (j < 0 || j >= next.length) return;
    [next[i], next[j]] = [next[j], next[i]];
    setOrder(next);
    run(() => reorderRows(table, next.map((x) => x.id)), (r) => !r.ok && setOrder(items));
  };
  return { order, move, reordering: pending };
}

function MoveButtons({ index, total, onMove }: { index: number; total: number; onMove: (i: number, d: -1 | 1) => void }) {
  return (
    <>
      <button type="button" onClick={() => onMove(index, -1)} disabled={index === 0} className="grid size-10 place-items-center rounded-lg hover:bg-sand/70 disabled:opacity-30">
        <ArrowUp aria-hidden className="size-4" /><span className="sr-only">Move up</span>
      </button>
      <button type="button" onClick={() => onMove(index, 1)} disabled={index === total - 1} className="grid size-10 place-items-center rounded-lg hover:bg-sand/70 disabled:opacity-30">
        <ArrowDown aria-hidden className="size-4" /><span className="sr-only">Move down</span>
      </button>
    </>
  );
}

// ---------------------------------------------------------------------------
// Timeline
// ---------------------------------------------------------------------------

type MilestoneForm = { year: string; title: string; description: string; imageUrl: string | null; category: string; isPlaceholder: boolean };
const emptyMilestone: MilestoneForm = { year: "", title: "", description: "", imageUrl: null, category: "", isPlaceholder: false };

export function TimelineEditor({ milestones }: { milestones: TimelineMilestone[] }) {
  const { order, move } = useOrderedList(milestones, "timeline_milestones");
  const [editing, setEditing] = useState<string | "new" | null>(null);
  return (
    <div className="space-y-4">
      <ol className="space-y-3">
        {order.map((m, i) =>
          editing === m.id ? (
            <li key={m.id}>
              <MilestoneFormView
                id={m.id}
                initial={{ year: m.year, title: m.title, description: m.description, imageUrl: m.imageUrl, category: m.category ?? "", isPlaceholder: m.isPlaceholder }}
                onDone={() => setEditing(null)}
              />
            </li>
          ) : (
            <li key={m.id} className={`flex items-start gap-3 rounded-xl border bg-paper p-4 ${m.isPlaceholder ? "border-[#e4cf9f]" : "border-sand-deep"}`}>
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-2 text-xs tracking-wide text-gold-deep uppercase">
                  {m.year} {m.category && <span className="text-mist normal-case">· {m.category}</span>} <PlaceholderBadge show={m.isPlaceholder} />
                </p>
                <p className="mt-1 font-serif text-xl">{m.title}</p>
                <p className="mt-1 line-clamp-2 text-sm text-earth">{m.description}</p>
              </div>
              <div className="flex shrink-0 flex-wrap justify-end">
                <MoveButtons index={i} total={order.length} onMove={move} />
                <button type="button" onClick={() => setEditing(m.id)} className="grid size-10 place-items-center rounded-lg hover:bg-sand/70">
                  <Pencil aria-hidden className="size-4" /><span className="sr-only">Edit {m.title}</span>
                </button>
                <DeleteButton label={m.title} action={() => deleteMilestone(m.id)} />
              </div>
            </li>
          ),
        )}
      </ol>
      {editing === "new" ? (
        <MilestoneFormView initial={emptyMilestone} onDone={() => setEditing(null)} />
      ) : (
        <button type="button" onClick={() => setEditing("new")} className="btn btn-outline">
          <Plus aria-hidden className="size-4" /> Add milestone
        </button>
      )}
    </div>
  );
}

function MilestoneFormView({ id, initial, onDone }: { id?: string; initial: MilestoneForm; onDone: () => void }) {
  const router = useRouter();
  const { run, pending } = useAction();
  const [form, setForm] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const key = id ?? "new";
  return (
    <form
      className="rounded-xl border border-gold bg-paper p-5"
      onSubmit={(e) => {
        e.preventDefault();
        run(() => saveMilestone({ id, ...form, imageUrl: form.imageUrl ?? "" }), (r) => {
          setErrors(!r.ok && r.fieldErrors ? r.fieldErrors : {});
          if (r.ok) {
            router.refresh();
            onDone();
          }
        });
      }}
    >
      <div className="grid gap-5 lg:grid-cols-[1fr_13rem]">
        <div className="grid gap-4 sm:grid-cols-2">
          <AdminField label="Year or date" htmlFor={`y-${key}`} error={errors.year} hint="e.g. 1985, or 12 March 1990">
            <input id={`y-${key}`} className="field" value={form.year} onChange={(e) => setForm({ ...form, year: e.target.value })} maxLength={40} />
          </AdminField>
          <AdminField label="Category (optional)" htmlFor={`c-${key}`} error={errors.category}>
            <input id={`c-${key}`} className="field" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} maxLength={80} placeholder="e.g. Family" />
          </AdminField>
          <div className="sm:col-span-2">
            <AdminField label="Title" htmlFor={`ti-${key}`} error={errors.title}>
              <input id={`ti-${key}`} className="field font-serif text-lg" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} maxLength={160} />
            </AdminField>
          </div>
          <div className="sm:col-span-2">
            <AdminField label="Description" htmlFor={`d-${key}`} error={errors.description}>
              <textarea id={`d-${key}`} rows={4} className="field" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </AdminField>
          </div>
          <label className="flex min-h-11 items-center gap-3 text-sm text-earth sm:col-span-2">
            <input type="checkbox" className="size-5 accent-[#7a6243]" checked={form.isPlaceholder} onChange={(e) => setForm({ ...form, isPlaceholder: e.target.checked })} />
            Placeholder (details still to be confirmed)
          </label>
        </div>
        <div>
          <p className="label">Photograph (optional)</p>
          <ImagePicker value={form.imageUrl} folder="timeline" label="photo" onChange={(u) => setForm({ ...form, imageUrl: u })} />
        </div>
      </div>
      <div className="mt-5 flex gap-3 border-t border-sand pt-4">
        <button type="submit" disabled={pending} className="btn btn-primary"><Spinner show={pending} /> {id ? "Save milestone" : "Add milestone"}</button>
        <button type="button" onClick={onDone} className="btn btn-outline"><X aria-hidden className="size-4" /> Cancel</button>
      </div>
    </form>
  );
}

// ---------------------------------------------------------------------------
// Legacy
// ---------------------------------------------------------------------------

type LegacyForm = { title: string; description: string; isPlaceholder: boolean };

export function LegacyEditor({ items }: { items: LegacyItem[] }) {
  const { order, move } = useOrderedList(items, "legacy_items");
  const [editing, setEditing] = useState<string | "new" | null>(null);
  return (
    <div className="space-y-4">
      <ol className="grid gap-3 lg:grid-cols-2">
        {order.map((item, i) =>
          editing === item.id ? (
            <li key={item.id} className="lg:col-span-2">
              <LegacyFormView id={item.id} initial={{ title: item.title, description: item.description, isPlaceholder: item.isPlaceholder }} onDone={() => setEditing(null)} />
            </li>
          ) : (
            <li key={item.id} className={`flex flex-col rounded-xl border bg-paper p-4 ${item.isPlaceholder ? "border-[#e4cf9f]" : "border-sand-deep"}`}>
              <div className="flex items-start gap-2">
                <div className="min-w-0 flex-1">
                  <PlaceholderBadge show={item.isPlaceholder} />
                  <p className="mt-1 font-serif text-xl">{item.title}</p>
                  <p className="mt-1 text-sm text-earth">{item.description}</p>
                </div>
              </div>
              <div className="mt-3 flex justify-end border-t border-sand pt-2">
                <MoveButtons index={i} total={order.length} onMove={move} />
                <button type="button" onClick={() => setEditing(item.id)} className="grid size-10 place-items-center rounded-lg hover:bg-sand/70">
                  <Pencil aria-hidden className="size-4" /><span className="sr-only">Edit {item.title}</span>
                </button>
                <DeleteButton label={item.title} action={() => deleteLegacyItem(item.id)} />
              </div>
            </li>
          ),
        )}
      </ol>
      {editing === "new" ? (
        <LegacyFormView initial={{ title: "", description: "", isPlaceholder: false }} onDone={() => setEditing(null)} />
      ) : (
        <button type="button" onClick={() => setEditing("new")} className="btn btn-outline">
          <Plus aria-hidden className="size-4" /> Add value or lesson
        </button>
      )}
    </div>
  );
}

function LegacyFormView({ id, initial, onDone }: { id?: string; initial: LegacyForm; onDone: () => void }) {
  const router = useRouter();
  const { run, pending } = useAction();
  const [form, setForm] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const key = id ?? "new";
  return (
    <form
      className="space-y-4 rounded-xl border border-gold bg-paper p-5"
      onSubmit={(e) => {
        e.preventDefault();
        run(() => saveLegacyItem({ id, ...form }), (r) => {
          setErrors(!r.ok && r.fieldErrors ? r.fieldErrors : {});
          if (r.ok) {
            router.refresh();
            onDone();
          }
        });
      }}
    >
      <AdminField label="Title" htmlFor={`lt-${key}`} error={errors.title} hint="A value, principle, teaching, or something he often said.">
        <input id={`lt-${key}`} className="field font-serif text-lg" value={form.title} maxLength={160} onChange={(e) => setForm({ ...form, title: e.target.value })} />
      </AdminField>
      <AdminField label="Description" htmlFor={`ld-${key}`} error={errors.description}>
        <textarea id={`ld-${key}`} rows={4} className="field" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value, isPlaceholder: form.isPlaceholder && e.target.value === initial.description })} />
      </AdminField>
      <label className="flex min-h-11 items-center gap-3 text-sm text-earth">
        <input type="checkbox" className="size-5 accent-[#7a6243]" checked={form.isPlaceholder} onChange={(e) => setForm({ ...form, isPlaceholder: e.target.checked })} />
        Still a placeholder
      </label>
      <div className="flex gap-3 border-t border-sand pt-4">
        <button type="submit" disabled={pending} className="btn btn-primary"><Spinner show={pending} /> {id ? "Save" : "Add"}</button>
        <button type="button" onClick={onDone} className="btn btn-outline"><X aria-hidden className="size-4" /> Cancel</button>
      </div>
    </form>
  );
}

function DeleteButton({ label, action }: { label: string; action: () => ReturnType<typeof deleteMilestone> }) {
  const router = useRouter();
  const { run, pending } = useAction();
  return (
    <ConfirmButton
      disabled={pending}
      className="grid size-10 place-items-center rounded-lg text-[#8a3f2f] hover:bg-[#f6e9e3]"
      title={`Delete “${label}”?`}
      description="This cannot be undone."
      confirmLabel="Delete"
      destructive
      onConfirm={() => run(action, () => router.refresh())}
    >
      <Trash2 aria-hidden className="size-4" /><span className="sr-only">Delete {label}</span>
    </ConfirmButton>
  );
}
