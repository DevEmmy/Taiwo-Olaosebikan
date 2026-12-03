"use client";

import { useRef, useState } from "react";
import { Crop, ImagePlus, Loader2, Trash2 } from "lucide-react";
import { uploadAdminImage } from "@/lib/admin-upload";
import type { PhotoEdit, Source } from "@/lib/image-edit";
import { PhotoAdjuster } from "./PhotoAdjuster";
import { useToast } from "./ui";

/**
 * Single-image field. A chosen photo opens the adjuster first (rotate, zoom,
 * frame), is compressed, uploaded, and the public URL is handed back. The
 * current photo can be re-adjusted the same way.
 */
export function ImagePicker({
  value,
  onChange,
  folder,
  label,
  aspect = "aspect-[4/3]",
  disabled,
}: {
  value: string | null;
  onChange: (url: string | null) => void;
  folder: "portraits" | "story" | "timeline" | "gallery" | "tributes";
  label: string;
  aspect?: string;
  disabled?: boolean;
}) {
  const toast = useToast();
  const input = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [editing, setEditing] = useState<Source | null>(null);

  async function upload(source: Source, edit: PhotoEdit) {
    setEditing(null);
    setProgress(0);
    try {
      const up = await uploadAdminImage(source, folder, setProgress, edit);
      onChange(up.url);
    } catch (e) {
      toast("error", e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setProgress(null);
      if (input.current) input.current.value = "";
    }
  }

  const busy = disabled || progress !== null;
  return (
    <div>
      <div className={`relative overflow-hidden rounded-lg border border-sand-deep bg-sand ${aspect}`}>
        {value ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={value} alt="" className="absolute inset-0 size-full object-cover" />
        ) : (
          <div className="absolute inset-0 grid place-items-center p-4 text-center text-xs text-mist">No photograph yet</div>
        )}
        {progress !== null && (
          <div className="absolute inset-0 grid place-items-center bg-charcoal/50 text-sm text-ivory">
            <span className="flex items-center gap-2">
              <Loader2 aria-hidden className="size-4 animate-spin" /> {progress > 0 ? `Uploading ${Math.round(progress * 100)}%` : "Preparing…"}
            </span>
          </div>
        )}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" disabled={busy} onClick={() => input.current?.click()} className="btn btn-outline min-h-10 py-1.5 text-sm">
          <ImagePlus aria-hidden className="size-4" /> {value ? "Replace" : "Upload"} {label}
        </button>
        {value && (
          <button type="button" disabled={busy} onClick={() => setEditing(value)} className="btn btn-outline min-h-10 py-1.5 text-sm">
            <Crop aria-hidden className="size-4" /> Rotate & crop
          </button>
        )}
        {value && (
          <button type="button" disabled={busy} onClick={() => onChange(null)} className="btn min-h-10 py-1.5 text-sm text-[#8a3f2f] hover:bg-[#f6e9e3]">
            <Trash2 aria-hidden className="size-4" /> Remove
          </button>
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
          title={typeof editing === "string" ? "Rotate & crop" : "Adjust before uploading"}
          applyLabel={typeof editing === "string" ? "Save changes" : "Upload"}
          onCancel={() => {
            setEditing(null);
            if (input.current) input.current.value = "";
          }}
          onApply={(edit) => upload(editing, edit)}
        />
      )}
    </div>
  );
}
