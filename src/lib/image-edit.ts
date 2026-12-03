"use client";

/**
 * In-browser photo preparation: rotate, zoom/pan (crop), resize and compress.
 *
 * Every upload on the site goes through `prepareImage`, which:
 *   - applies the photo's EXIF orientation and any manual rotation,
 *   - crops to the chosen framing,
 *   - scales down to a sensible maximum size,
 *   - encodes as WebP (or JPEG where WebP encoding isn't available), lowering
 *     quality and then size until the file fits a byte budget,
 *   - and, by re-encoding, strips all metadata (including GPS location).
 */

export type Rotation = 0 | 90 | 180 | 270;

export type PhotoEdit = {
  rotation: Rotation;
  /** 1 = whole photo; up to 4 = zoomed in. */
  zoom: number;
  /** Pan of the crop centre, as a fraction of the rotated photo's width/height. */
  panX: number;
  panY: number;
};

export const NO_EDIT: PhotoEdit = { rotation: 0, zoom: 1, panX: 0, panY: 0 };
export const MAX_ZOOM = 4;

export function isEdited(e: PhotoEdit): boolean {
  return e.rotation !== 0 || e.zoom !== 1 || e.panX !== 0 || e.panY !== 0;
}

export function rotate(e: PhotoEdit, dir: 1 | -1): PhotoEdit {
  const rotation = (((e.rotation + dir * 90) % 360) + 360) % 360;
  // Framing is relative to the rotated photo, so start fresh after turning it.
  return { ...e, rotation: rotation as Rotation, panX: 0, panY: 0 };
}

export type Source = File | Blob | string;

/** Decodes a photo, honouring its EXIF orientation. URLs must allow CORS (same site or Supabase Storage). */
export async function loadBitmap(src: Source): Promise<ImageBitmap> {
  const blob =
    typeof src === "string"
      ? await fetch(src, { mode: "cors", cache: "no-store" }).then((r) => {
          if (!r.ok) throw new Error(`Could not load the photograph (${r.status}).`);
          return r.blob();
        })
      : src;
  try {
    return await createImageBitmap(blob, { imageOrientation: "from-image" });
  } catch {
    throw new Error("This photo format can't be opened in this browser. Please use a JPEG or PNG.");
  }
}

/** Geometry of an edit: the rotated photo, and the cropped area within it. */
export function geometry(bitmap: { width: number; height: number }, e: PhotoEdit) {
  const turned = e.rotation === 90 || e.rotation === 270;
  const rotW = turned ? bitmap.height : bitmap.width;
  const rotH = turned ? bitmap.width : bitmap.height;
  const zoom = Math.min(MAX_ZOOM, Math.max(1, e.zoom));
  const cropW = rotW / zoom;
  const cropH = rotH / zoom;
  const maxPanX = (rotW - cropW) / 2;
  const maxPanY = (rotH - cropH) / 2;
  const panX = Math.max(-maxPanX, Math.min(maxPanX, e.panX * rotW));
  const panY = Math.max(-maxPanY, Math.min(maxPanY, e.panY * rotH));
  return { rotW, rotH, cropW, cropH, panX, panY, maxPanX, maxPanY, zoom };
}

/** Clamps a pan so the crop never leaves the photo. */
export function clampPan(bitmap: { width: number; height: number }, e: PhotoEdit): PhotoEdit {
  const g = geometry(bitmap, e);
  return { ...e, zoom: g.zoom, panX: g.rotW ? g.panX / g.rotW : 0, panY: g.rotH ? g.panY / g.rotH : 0 };
}

/** Draws the edited photo onto a canvas no larger than `maxSize` on its longest side. */
export function renderEdited(bitmap: ImageBitmap, e: PhotoEdit, maxSize: number, canvas?: HTMLCanvasElement) {
  const g = geometry(bitmap, e);
  const scale = Math.min(1, maxSize / Math.max(g.cropW, g.cropH));
  const W = Math.max(1, Math.round(g.cropW * scale));
  const H = Math.max(1, Math.round(g.cropH * scale));
  const c = canvas ?? document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d");
  if (!ctx) throw new Error("Your browser could not prepare this photo.");
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, W, H);
  const k = W / g.cropW;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.translate(W / 2, H / 2);
  ctx.scale(k, k);
  ctx.translate(-g.panX, -g.panY);
  ctx.rotate((e.rotation * Math.PI) / 180);
  ctx.drawImage(bitmap, -bitmap.width / 2, -bitmap.height / 2);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  return c;
}

function toBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

let webpSupport: boolean | null = null;
async function canEncodeWebp(): Promise<boolean> {
  if (webpSupport !== null) return webpSupport;
  const c = document.createElement("canvas");
  c.width = c.height = 2;
  const b = await toBlob(c, "image/webp", 0.8);
  webpSupport = b?.type === "image/webp";
  return webpSupport;
}

/**
 * Encodes within a byte budget: quality steps down first, then dimensions,
 * never below `minSize` px on the long side.
 */
export async function compressCanvas(
  canvas: HTMLCanvasElement,
  { targetBytes, minSize = 1200 }: { targetBytes: number; minSize?: number },
): Promise<{ blob: Blob; width: number; height: number }> {
  const type = (await canEncodeWebp()) ? "image/webp" : "image/jpeg";
  const qualities = type === "image/webp" ? [0.82, 0.76, 0.7, 0.64] : [0.84, 0.78, 0.72, 0.66];
  let current = canvas;
  let best: Blob | null = null;
  for (let pass = 0; pass < 6; pass++) {
    for (const q of qualities) {
      const blob = await toBlob(current, type, q);
      if (!blob) continue;
      if (!best || blob.size < best.size) best = blob;
      if (blob.size <= targetBytes) return { blob, width: current.width, height: current.height };
    }
    const longSide = Math.max(current.width, current.height);
    if (longSide <= minSize) break;
    const s = Math.max(minSize / longSide, 0.8);
    const next = document.createElement("canvas");
    next.width = Math.round(current.width * s);
    next.height = Math.round(current.height * s);
    const ctx = next.getContext("2d")!;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(current, 0, 0, next.width, next.height);
    current = next;
    best = null;
  }
  const blob = best ?? (await toBlob(current, "image/jpeg", 0.7));
  if (!blob) throw new Error("Your browser could not compress this photo.");
  return { blob, width: current.width, height: current.height };
}

export type PreparedImage = { file: File; width: number; height: number; originalBytes: number };

export const ADMIN_IMAGE = { maxSize: 2400, targetBytes: 700 * 1024 };
export const VISITOR_IMAGE = { maxSize: 2000, targetBytes: 600 * 1024 };

/** Applies an edit, resizes and compresses. */
export async function prepareImage(
  src: Source,
  edit: PhotoEdit = NO_EDIT,
  { maxSize, targetBytes, name = "photo" }: { maxSize: number; targetBytes: number; name?: string },
): Promise<PreparedImage> {
  const originalBytes = typeof src === "string" ? 0 : src.size;
  const bitmap = await loadBitmap(src);
  try {
    const canvas = renderEdited(bitmap, edit, maxSize);
    const { blob, width, height } = await compressCanvas(canvas, { targetBytes });
    const ext = blob.type === "image/webp" ? "webp" : "jpg";
    const base = (typeof src !== "string" && src instanceof File ? src.name : name).replace(/\.[^.]+$/, "") || "photo";
    return { file: new File([blob], `${base}.${ext}`, { type: blob.type }), width, height, originalBytes };
  } finally {
    bitmap.close();
  }
}

export function formatBytes(n: number): string {
  if (n >= 1024 * 1024) return `${(n / 1024 / 1024).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(n / 1024))} KB`;
}
