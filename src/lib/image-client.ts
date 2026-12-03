"use client";

import { NO_EDIT, VISITOR_IMAGE, prepareImage } from "@/lib/image-edit";

/**
 * Prepares a photo for upload: orientation fixed, resized, compressed (WebP
 * where supported) and stripped of metadata. Returns the original file only
 * if the browser cannot decode it.
 */
export async function resizeImage(
  file: File,
  opts: { maxSize?: number; targetBytes?: number } = {},
): Promise<{ file: File; width: number; height: number }> {
  try {
    const { file: out, width, height } = await prepareImage(file, NO_EDIT, {
      maxSize: opts.maxSize ?? VISITOR_IMAGE.maxSize,
      targetBytes: opts.targetBytes ?? VISITOR_IMAGE.targetBytes,
    });
    return { file: out, width, height };
  } catch {
    const dims = await readDimensions(file).catch(() => ({ width: 0, height: 0 }));
    return { file, ...dims };
  }
}

export function readDimensions(file: File): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      resolve({ width: img.naturalWidth, height: img.naturalHeight });
      URL.revokeObjectURL(url);
    };
    img.onerror = (e) => {
      URL.revokeObjectURL(url);
      reject(e);
    };
    img.src = url;
  });
}

/** POST with upload progress (fetch cannot report upload progress). */
export function xhrUpload<T = unknown>(
  url: string,
  body: XMLHttpRequestBodyInit,
  {
    method = "POST",
    headers = {},
    onProgress,
  }: { method?: string; headers?: Record<string, string>; onProgress?: (fraction: number) => void } = {},
): Promise<{ status: number; data: T | null }> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(method, url);
    Object.entries(headers).forEach(([k, v]) => xhr.setRequestHeader(k, v));
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress?.(e.loaded / e.total);
    };
    xhr.onload = () => {
      let data: T | null = null;
      try {
        data = JSON.parse(xhr.responseText);
      } catch {
        data = null;
      }
      resolve({ status: xhr.status, data });
    };
    xhr.onerror = () => reject(new Error("network"));
    xhr.send(body);
  });
}
