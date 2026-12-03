"use client";

import { GALLERY_BUCKET } from "@/lib/constants";
import { xhrUpload } from "@/lib/image-client";
import { ADMIN_IMAGE, NO_EDIT, prepareImage, type PhotoEdit, type Source } from "@/lib/image-edit";
import { getBrowserClient } from "@/lib/supabase/browser";
import { getSupabaseAnonKey, getSupabaseUrl } from "@/lib/supabase/env";

export type UploadedImage = {
  url: string;
  path: string;
  width: number | null;
  height: number | null;
  name: string;
};

/**
 * Uploads an image straight from the browser to the public gallery bucket
 * using the administrator's session (storage RLS requires an admin), with
 * progress reporting. Every photo is rotated/cropped as edited, resized to
 * at most 2400px and compressed (see image-edit.ts) before it is sent.
 */
export async function uploadAdminImage(
  file: Source,
  folder: "gallery" | "portraits" | "story" | "timeline" | "tributes",
  onProgress?: (fraction: number) => void,
  edit: PhotoEdit = NO_EDIT,
): Promise<UploadedImage & { bytes: number; originalBytes: number }> {
  const supabase = getBrowserClient();
  if (!supabase) throw new Error("Supabase is not configured.");
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) throw new Error("Your session has expired. Please sign in again.");

  const name = typeof file === "string" ? "photo" : file instanceof File ? file.name : "photo";
  if (typeof file !== "string" && file.type && !file.type.startsWith("image/") && !/\.(heic|heif)$/i.test(name)) {
    throw new Error(`${name} is not an image.`);
  }
  const { file: prepared, width, height, originalBytes } = await prepareImage(file, edit, { ...ADMIN_IMAGE, name });
  if (!["image/jpeg", "image/png", "image/webp"].includes(prepared.type)) {
    throw new Error(`${name}: please use JPEG, PNG or WebP.`);
  }
  if (prepared.size > 15 * 1024 * 1024) throw new Error(`${name} is larger than 15 MB.`);

  const ext = prepared.type === "image/png" ? "png" : prepared.type === "image/webp" ? "webp" : "jpg";
  const path = `${folder}/${new Date().toISOString().slice(0, 10)}-${crypto.randomUUID()}.${ext}`;

  const res = await xhrUpload<{ message?: string; error?: string }>(
    `${getSupabaseUrl()}/storage/v1/object/${GALLERY_BUCKET}/${path}`,
    prepared,
    {
      headers: {
        Authorization: `Bearer ${session.access_token}`,
        apikey: getSupabaseAnonKey(),
        "Content-Type": prepared.type,
        "x-upsert": "false",
        "cache-control": "31536000",
      },
      onProgress,
    },
  );
  if (res.status < 200 || res.status >= 300) {
    throw new Error(res.data?.message || res.data?.error || `Upload failed (${res.status}).`);
  }
  const { data } = supabase.storage.from(GALLERY_BUCKET).getPublicUrl(path);
  return {
    url: data.publicUrl,
    path,
    width: width || null,
    height: height || null,
    name,
    bytes: prepared.size,
    originalBytes,
  };
}
