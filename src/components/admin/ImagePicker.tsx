"use client";

import { useRef, useState } from "react";
import { ImagePlus, Loader2, Trash2 } from "lucide-react";
import { uploadAdminImage } from "@/lib/admin-upload";
import { useToast } from "./ui";

/** Single-image field: uploads to storage, then hands the public URL back. */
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

  async function pick(file?: File) {
    if (!file) return;
    setProgress(0);
    try {
      const up = await uploadAdminImage(file, folder, setProgress);
      onChange(up.url);
    } catch (e) {
      toast("error", e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setProgress(null);
      if (input.current) input.current.value = "";
    }
  }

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
              <Loader2 aria-hidden className="size-4 animate-spin" /> Uploading {Math.round(progress * 100)}%
            </span>
          </div>
        )}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          disabled={disabled || progress !== null}
          onClick={() => input.current?.click()}
          className="btn btn-outline min-h-10 py-1.5 text-sm"
        >
          <ImagePlus aria-hidden className="size-4" /> {value ? "Replace" : "Upload"} {label}
        </button>
        {value && (
          <button type="button" disabled={disabled || progress !== null} onClick={() => onChange(null)} className="btn min-h-10 py-1.5 text-sm text-[#8a3f2f] hover:bg-[#f6e9e3]">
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
          onChange={(e) => pick(e.target.files?.[0])}
        />
      </div>
    </div>
  );
}
