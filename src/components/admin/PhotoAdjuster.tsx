"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2, Minus, Plus, RotateCcw, RotateCw, Undo2, X } from "lucide-react";
import {
  MAX_ZOOM,
  NO_EDIT,
  clampPan,
  geometry,
  loadBitmap,
  renderEdited,
  rotate,
  type PhotoEdit,
  type Source,
} from "@/lib/image-edit";

/**
 * Full-screen editor: rotate in quarter turns, zoom, and drag (or pinch) to
 * frame the photo. The preview is exactly what will be saved.
 */
export function PhotoAdjuster({
  source,
  initial = NO_EDIT,
  title = "Adjust photograph",
  applyLabel = "Apply",
  busy = false,
  onCancel,
  onApply,
}: {
  source: Source;
  initial?: PhotoEdit;
  title?: string;
  applyLabel?: string;
  busy?: boolean;
  onCancel: () => void;
  onApply: (edit: PhotoEdit) => void;
}) {
  const [bitmap, setBitmap] = useState<ImageBitmap | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [edit, setEdit] = useState<PhotoEdit>(initial);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let alive = true;
    let bmp: ImageBitmap | null = null;
    loadBitmap(source)
      .then((b) => {
        bmp = b;
        if (alive) setBitmap(b);
        else b.close();
      })
      .catch((e) => alive && setError(e instanceof Error ? e.message : "Could not open this photograph."));
    return () => {
      alive = false;
      bmp?.close();
    };
  }, [source]);

  // Redraw the preview whenever the edit changes.
  useEffect(() => {
    if (!bitmap || !canvasRef.current) return;
    const id = requestAnimationFrame(() => {
      if (canvasRef.current) renderEdited(bitmap, edit, 1100, canvasRef.current);
    });
    return () => cancelAnimationFrame(id);
  }, [bitmap, edit]);

  const update = useCallback(
    (next: PhotoEdit) => setEdit(bitmap ? clampPan(bitmap, next) : next),
    [bitmap],
  );

  // Escape closes; focus the dialog for keyboard controls.
  useEffect(() => {
    dialogRef.current?.focus();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  // ---- Dragging and pinching --------------------------------------------
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinchStart = useRef<{ dist: number; zoom: number } | null>(null);

  function panBy(dxCss: number, dyCss: number) {
    if (!bitmap || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    setEdit((e) => {
      const g = geometry(bitmap, e);
      const perPx = g.cropW / rect.width; // photo pixels per screen pixel
      return clampPan(bitmap, {
        ...e,
        panX: (g.panX - dxCss * perPx) / g.rotW,
        panY: (g.panY - dyCss * perPx) / g.rotH,
      });
    });
  }

  function onPointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      pinchStart.current = { dist: Math.hypot(a.x - b.x, a.y - b.y), zoom: edit.zoom };
    }
  }
  function onPointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    const prev = pointers.current.get(e.pointerId);
    if (!prev) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2 && pinchStart.current) {
      const [a, b] = [...pointers.current.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      const zoom = Math.min(MAX_ZOOM, Math.max(1, (pinchStart.current.zoom * dist) / pinchStart.current.dist));
      update({ ...edit, zoom });
    } else if (pointers.current.size === 1) {
      panBy(e.clientX - prev.x, e.clientY - prev.y);
    }
  }
  function onPointerUp(e: React.PointerEvent<HTMLCanvasElement>) {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinchStart.current = null;
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Escape") return onCancel();
    if (!bitmap || (e.target as HTMLElement).tagName === "INPUT") return;
    const step = e.shiftKey ? 40 : 10;
    const keys: Record<string, () => void> = {
      ArrowLeft: () => panBy(step, 0),
      ArrowRight: () => panBy(-step, 0),
      ArrowUp: () => panBy(0, step),
      ArrowDown: () => panBy(0, -step),
      "+": () => update({ ...edit, zoom: Math.min(MAX_ZOOM, edit.zoom + 0.1) }),
      "=": () => update({ ...edit, zoom: Math.min(MAX_ZOOM, edit.zoom + 0.1) }),
      "-": () => update({ ...edit, zoom: Math.max(1, edit.zoom - 0.1) }),
      r: () => update(rotate(edit, 1)),
      R: () => update(rotate(edit, -1)),
    };
    if (keys[e.key]) {
      e.preventDefault();
      keys[e.key]();
    }
  }

  const iconBtn = "grid size-12 place-items-center rounded-full bg-ivory/10 text-ivory transition-colors hover:bg-ivory/20 disabled:opacity-40";

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={title}
      tabIndex={-1}
      onKeyDown={onKeyDown}
      className="fixed inset-0 z-[90] flex flex-col bg-[#1d1b19] text-ivory outline-none"
    >
      <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <p className="font-serif text-xl">{title}</p>
        <button type="button" onClick={onCancel} className="grid size-11 place-items-center rounded-full hover:bg-ivory/10">
          <X aria-hidden className="size-5" />
          <span className="sr-only">Cancel</span>
        </button>
      </div>

      <div className="relative flex min-h-0 flex-1 items-center justify-center p-4">
        {error ? (
          <p role="alert" className="max-w-sm text-center text-sand">{error}</p>
        ) : !bitmap ? (
          <Loader2 aria-hidden className="size-8 animate-spin text-sand" />
        ) : (
          <canvas
            ref={canvasRef}
            aria-label="Photo preview. Drag to move the photo; use the zoom control to enlarge."
            className="max-h-full max-w-full cursor-grab touch-none rounded shadow-2xl active:cursor-grabbing"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            onWheel={(e) => update({ ...edit, zoom: Math.min(MAX_ZOOM, Math.max(1, edit.zoom * (e.deltaY < 0 ? 1.08 : 0.93))) })}
          />
        )}
      </div>

      <div className="space-y-4 border-t border-ivory/10 px-4 pt-4 pb-6 sm:px-6">
        <div className="mx-auto flex max-w-xl items-center gap-3">
          <button type="button" className={iconBtn} disabled={!bitmap} onClick={() => update(rotate(edit, -1))}>
            <RotateCcw aria-hidden className="size-5" />
            <span className="sr-only">Rotate left</span>
          </button>
          <button type="button" className={iconBtn} disabled={!bitmap} onClick={() => update(rotate(edit, 1))}>
            <RotateCw aria-hidden className="size-5" />
            <span className="sr-only">Rotate right</span>
          </button>
          <span className="mx-1 h-8 w-px bg-ivory/15" aria-hidden />
          <button type="button" className={iconBtn} disabled={!bitmap || edit.zoom <= 1} onClick={() => update({ ...edit, zoom: Math.max(1, edit.zoom - 0.25) })}>
            <Minus aria-hidden className="size-5" />
            <span className="sr-only">Zoom out</span>
          </button>
          <label className="flex flex-1 items-center gap-3">
            <span className="sr-only">Zoom</span>
            <input
              type="range"
              min={1}
              max={MAX_ZOOM}
              step={0.01}
              value={edit.zoom}
              disabled={!bitmap}
              onChange={(e) => update({ ...edit, zoom: Number(e.target.value) })}
              className="w-full accent-[#a58b68]"
            />
          </label>
          <button type="button" className={iconBtn} disabled={!bitmap || edit.zoom >= MAX_ZOOM} onClick={() => update({ ...edit, zoom: Math.min(MAX_ZOOM, edit.zoom + 0.25) })}>
            <Plus aria-hidden className="size-5" />
            <span className="sr-only">Zoom in</span>
          </button>
        </div>
        <p className="text-center text-xs text-sand/70">
          Drag to move · pinch or use the slider to zoom · {Math.round(edit.zoom * 100)}% · turned {edit.rotation}°
        </p>
        <div className="mx-auto flex max-w-xl flex-col-reverse gap-3 sm:flex-row sm:justify-between">
          <button type="button" onClick={() => setEdit(NO_EDIT)} disabled={busy} className="btn border border-ivory/25 text-ivory hover:bg-ivory/10">
            <Undo2 aria-hidden className="size-4" /> Reset
          </button>
          <div className="flex flex-col-reverse gap-3 sm:flex-row">
            <button type="button" onClick={onCancel} disabled={busy} className="btn border border-ivory/25 text-ivory hover:bg-ivory/10">
              Cancel
            </button>
            <button type="button" onClick={() => onApply(edit)} disabled={!bitmap || busy} className="btn bg-gold text-white hover:bg-gold-deep">
              {busy && <Loader2 aria-hidden className="size-4 animate-spin" />}
              {applyLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Small rendered preview (data URL) of an edited photo, for thumbnails. */
export async function editedThumbnail(source: Source, edit: PhotoEdit, size = 320): Promise<string> {
  const bmp = await loadBitmap(source);
  try {
    return renderEdited(bmp, edit, size).toDataURL("image/jpeg", 0.8);
  } finally {
    bmp.close();
  }
}
