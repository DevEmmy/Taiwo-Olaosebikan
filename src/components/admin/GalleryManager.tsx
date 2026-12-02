"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, CheckCircle2, ImagePlus, Loader2, Star, Trash2, UserRound, XCircle } from "lucide-react";
import {
  addGalleryImages,
  deleteGalleryImage,
  reorderRows,
  setGalleryFeatured,
  setHeroFromGallery,
  updateGalleryImage,
} from "@/app/admin/actions";
import { uploadAdminImage } from "@/lib/admin-upload";
import { GALLERY_CATEGORIES, type GalleryCategory } from "@/lib/constants";
import type { GalleryImage } from "@/lib/types";
import { ConfirmButton, Spinner, useAction, useToast } from "./ui";

type Item = { key: string; file: File; progress: number; status: "queued" | "uploading" | "done" | "error"; error?: string };

export function GalleryManager({ images, heroUrl }: { images: GalleryImage[]; heroUrl: string | null }) {
  const router = useRouter();
  const toast = useToast();
  const [order, setOrder] = useState(images);
  useEffect(() => setOrder(images), [images]);
  const reorder = useAction();

  // ---- Bulk upload ----
  const [queue, setQueue] = useState<Item[]>([]);
  const [category, setCategory] = useState<GalleryCategory>("other-memories");
  const [imageDate, setImageDate] = useState("");
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  function addFiles(list: FileList | File[]) {
    const files = Array.from(list).filter((f) => f.type.startsWith("image/"));
    if (!files.length) return toast("error", "Please choose image files.");
    setQueue((q) => [...q, ...files.map((file) => ({ key: crypto.randomUUID(), file, progress: 0, status: "queued" as const }))]);
  }

  async function startUpload() {
    setUploading(true);
    const uploaded: Parameters<typeof addGalleryImages>[0] = [];
    for (const item of queue.filter((i) => i.status === "queued" || i.status === "error")) {
      const update = (patch: Partial<Item>) => setQueue((q) => q.map((x) => (x.key === item.key ? { ...x, ...patch } : x)));
      update({ status: "uploading", progress: 0, error: undefined });
      try {
        const up = await uploadAdminImage(item.file, "gallery", (p) => update({ progress: p }));
        uploaded.push({
          imageUrl: up.url,
          storagePath: up.path,
          caption: "",
          category,
          imageDate,
          width: up.width,
          height: up.height,
        });
        update({ status: "done", progress: 1 });
      } catch (e) {
        update({ status: "error", error: e instanceof Error ? e.message : "Upload failed" });
      }
    }
    if (uploaded.length) {
      const r = await addGalleryImages(uploaded);
      toast(r.ok ? "success" : "error", r.message ?? "");
      if (r.ok) {
        setQueue((q) => q.filter((x) => x.status !== "done"));
        router.refresh();
      }
    }
    setUploading(false);
  }

  function move(index: number, dir: -1 | 1) {
    const next = [...order];
    const j = index + dir;
    if (j < 0 || j >= next.length) return;
    [next[index], next[j]] = [next[j], next[index]];
    setOrder(next);
    reorder.run(() => reorderRows("gallery_images", next.map((i) => i.id)), (r) => !r.ok && setOrder(images));
  }

  return (
    <div className="space-y-10">
      <section aria-labelledby="upload-heading" className="rounded-xl border border-sand-deep bg-paper p-5 sm:p-6">
        <h2 id="upload-heading" className="text-2xl">Upload photographs</h2>
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            addFiles(e.dataTransfer.files);
          }}
          className={`mt-4 flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed p-8 text-center transition-colors ${
            dragging ? "border-gold bg-[#f6eedf]" : "border-gold/60"
          }`}
        >
          <ImagePlus aria-hidden className="size-7 text-gold-deep" />
          <p className="text-sm text-earth">Drag photographs here, or</p>
          <button type="button" onClick={() => input.current?.click()} className="btn btn-outline min-h-10 py-1.5 text-sm">
            Choose photographs
          </button>
          <p className="text-xs text-mist">JPEG, PNG or WebP. Select as many as you like; very large photos are resized to 3000px.</p>
          <input ref={input} type="file" multiple accept="image/jpeg,image/png,image/webp,image/heic,image/heif" className="sr-only" tabIndex={-1} aria-hidden onChange={(e) => e.target.files && addFiles(e.target.files)} />
        </div>

        {queue.length > 0 && (
          <div className="mt-5 space-y-4">
            <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
              <div>
                <label htmlFor="batch-cat" className="label">Category for this batch</label>
                <select id="batch-cat" className="field" value={category} onChange={(e) => setCategory(e.target.value as GalleryCategory)}>
                  {GALLERY_CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="batch-date" className="label">Date (optional)</label>
                <input id="batch-date" className="field" placeholder="e.g. 1985 or Christmas 1999" value={imageDate} onChange={(e) => setImageDate(e.target.value)} maxLength={60} />
              </div>
              <button type="button" onClick={startUpload} disabled={uploading || !queue.some((q) => q.status !== "done")} className="btn btn-primary">
                <Spinner show={uploading} /> Upload {queue.filter((q) => q.status !== "done").length}
              </button>
            </div>
            <ul className="divide-y divide-sand rounded-lg border border-sand">
              {queue.map((q) => (
                <li key={q.key} className="flex items-center gap-3 px-3 py-2 text-sm">
                  {q.status === "done" ? <CheckCircle2 aria-hidden className="size-4 text-[#3f7a55]" /> : q.status === "error" ? <XCircle aria-hidden className="size-4 text-[#8a3f2f]" /> : q.status === "uploading" ? <Loader2 aria-hidden className="size-4 animate-spin" /> : <span className="size-4" />}
                  <span className="min-w-0 flex-1 truncate">{q.file.name}</span>
                  {q.status === "error" ? (
                    <span className="text-xs text-[#8a3f2f]">{q.error}</span>
                  ) : (
                    <span className="w-24">
                      <span className="block h-1 overflow-hidden rounded-full bg-sand">
                        <span className="block h-full bg-gold transition-[width]" style={{ width: `${Math.round(q.progress * 100)}%` }} />
                      </span>
                    </span>
                  )}
                  {!uploading && q.status !== "uploading" && (
                    <button type="button" onClick={() => setQueue((x) => x.filter((y) => y.key !== q.key))} className="rounded p-1 text-mist hover:text-charcoal">
                      <XCircle aria-hidden className="size-4" />
                      <span className="sr-only">Remove {q.file.name} from queue</span>
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <section aria-labelledby="manage-heading">
        <div className="flex items-baseline justify-between">
          <h2 id="manage-heading" className="text-2xl">All photographs ({order.length})</h2>
          {reorder.pending && <span className="flex items-center gap-2 text-sm text-mist"><Spinner show /> Saving order…</span>}
        </div>
        {order.length === 0 ? (
          <p className="mt-4 rounded-xl border border-dashed border-sand-deep p-10 text-center text-sm text-mist">
            No photographs yet. The public gallery shows an elegant “being gathered” message until you add some.
          </p>
        ) : (
          <ul className="mt-4 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {order.map((img, i) => (
              <GalleryCard key={img.id} image={img} index={i} total={order.length} isHero={img.imageUrl === heroUrl} onMove={move} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function GalleryCard({
  image,
  index,
  total,
  isHero,
  onMove,
}: {
  image: GalleryImage;
  index: number;
  total: number;
  isHero: boolean;
  onMove: (i: number, dir: -1 | 1) => void;
}) {
  const router = useRouter();
  const { run, pending } = useAction();
  const [form, setForm] = useState({
    caption: image.caption ?? "",
    altText: image.altText ?? "",
    category: image.category,
    imageDate: image.imageDate ?? "",
  });
  const dirty =
    form.caption !== (image.caption ?? "") ||
    form.altText !== (image.altText ?? "") ||
    form.category !== image.category ||
    form.imageDate !== (image.imageDate ?? "");
  const id = image.id;
  const refresh = () => router.refresh();

  return (
    <li className="flex flex-col overflow-hidden rounded-xl border border-sand-deep bg-paper">
      <div className="relative aspect-[4/3] bg-sand">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={image.imageUrl} alt={image.altText || image.caption || ""} loading="lazy" className="absolute inset-0 size-full object-cover" />
        <div className="absolute top-2 left-2 flex gap-1">
          {image.isFeatured && <span className="rounded-full bg-gold px-2 py-0.5 text-[0.65rem] font-semibold text-white uppercase">Featured</span>}
          {isHero && <span className="rounded-full bg-charcoal px-2 py-0.5 text-[0.65rem] font-semibold text-ivory uppercase">Hero portrait</span>}
        </div>
        <span className="absolute top-2 right-2 rounded-full bg-paper/90 px-2 py-0.5 text-xs text-earth">#{index + 1}</span>
      </div>
      {image.contributedBy && <p className="px-4 pt-3 text-xs text-mist">Shared by {image.contributedBy}</p>}
      <form
        className="flex flex-1 flex-col gap-3 p-4"
        onSubmit={(e) => {
          e.preventDefault();
          run(() => updateGalleryImage({ id, ...form }), refresh);
        }}
      >
        <label className="sr-only" htmlFor={`cap-${id}`}>Title or caption</label>
        <input id={`cap-${id}`} className="field min-h-10 py-2 text-sm" placeholder="Title / caption" value={form.caption} maxLength={500} onChange={(e) => setForm({ ...form, caption: e.target.value })} />
        <div className="grid grid-cols-2 gap-2">
          <label className="sr-only" htmlFor={`cat-${id}`}>Category</label>
          <select id={`cat-${id}`} className="field min-h-10 py-2 text-sm" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as GalleryCategory })}>
            {GALLERY_CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
          </select>
          <label className="sr-only" htmlFor={`date-${id}`}>Date</label>
          <input id={`date-${id}`} className="field min-h-10 py-2 text-sm" placeholder="Date (optional)" value={form.imageDate} maxLength={60} onChange={(e) => setForm({ ...form, imageDate: e.target.value })} />
        </div>
        <label className="sr-only" htmlFor={`alt-${id}`}>Description for screen readers</label>
        <input id={`alt-${id}`} className="field min-h-10 py-2 text-sm" placeholder="Describe the photo (for screen readers)" value={form.altText} maxLength={300} onChange={(e) => setForm({ ...form, altText: e.target.value })} />
        <button type="submit" disabled={!dirty || pending} className="btn btn-primary min-h-10 py-1.5 text-sm">
          <Spinner show={pending} /> Save details
        </button>
        <div className="mt-auto flex flex-wrap items-center gap-1 border-t border-sand pt-3">
          <button type="button" onClick={() => onMove(index, -1)} disabled={index === 0} className="grid size-10 place-items-center rounded-lg text-earth hover:bg-sand/70 disabled:opacity-30">
            <ArrowUp aria-hidden className="size-4" />
            <span className="sr-only">Move earlier</span>
          </button>
          <button type="button" onClick={() => onMove(index, 1)} disabled={index === total - 1} className="grid size-10 place-items-center rounded-lg text-earth hover:bg-sand/70 disabled:opacity-30">
            <ArrowDown aria-hidden className="size-4" />
            <span className="sr-only">Move later</span>
          </button>
          <button
            type="button"
            disabled={pending}
            aria-pressed={image.isFeatured}
            onClick={() => run(() => setGalleryFeatured(id, !image.isFeatured), refresh)}
            className={`grid size-10 place-items-center rounded-lg hover:bg-sand/70 ${image.isFeatured ? "text-gold-deep" : "text-earth"}`}
          >
            <Star aria-hidden className={`size-4 ${image.isFeatured ? "fill-current" : ""}`} />
            <span className="sr-only">{image.isFeatured ? "Unfeature" : "Feature on homepage"}</span>
          </button>
          <button
            type="button"
            disabled={pending || isHero}
            onClick={() => run(() => setHeroFromGallery(id), refresh)}
            className="grid size-10 place-items-center rounded-lg text-earth hover:bg-sand/70 disabled:opacity-30"
            title="Use as hero portrait"
          >
            <UserRound aria-hidden className="size-4" />
            <span className="sr-only">Use as hero portrait</span>
          </button>
          <span className="flex-1" />
          <ConfirmButton
            className="grid size-10 place-items-center rounded-lg text-[#8a3f2f] hover:bg-[#f6e9e3]"
            title="Delete this photograph?"
            description={`It will be removed from the gallery${isHero ? " and from the hero portrait" : ""} and deleted from storage. This cannot be undone.`}
            confirmLabel="Delete"
            destructive
            onConfirm={() => run(() => deleteGalleryImage(id), refresh)}
          >
            <Trash2 aria-hidden className="size-4" />
            <span className="sr-only">Delete photograph</span>
          </ConfirmButton>
        </div>
      </form>
    </li>
  );
}
