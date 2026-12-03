"use client";

import { GALLERY_BUCKET } from "@/lib/constants";
import { resizeImage, xhrUpload } from "@/lib/image-client";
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
 * progress reporting. Large photographs are resized to at most 3000px.
 */
export async function uploadAdminImage(
  file: File,
  folder: "gallery" | "portraits" | "story" | "timeline" | "tributes",
  onProgress?: (fraction: number) => void,
): Promise<UploadedImage> {
  const supabase = getBrowserClient();
  if (!supabase) throw new Error("Supabase is not configured.");
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) throw new Error("Your session has expired. Please sign in again.");

  if (!file.type.startsWith("image/")) throw new Error(`${file.name} is not an image.`);
  const { file: prepared, width, height } = await resizeImage(file, { maxSize: 3000, quality: 0.9 });
  if (!["image/jpeg", "image/png", "image/webp"].includes(prepared.type)) {
    throw new Error(`${file.name}: please use JPEG, PNG or WebP.`);
  }
  if (prepared.size > 15 * 1024 * 1024) throw new Error(`${file.name} is larger than 15 MB.`);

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
  return { url: data.publicUrl, path, width: width || null, height: height || null, name: file.name };
}
