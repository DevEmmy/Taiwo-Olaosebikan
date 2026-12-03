import "server-only";

import { createHash, randomUUID } from "node:crypto";
import { MIN_FILL_SECONDS, RATE_LIMIT, TRIBUTE_BUCKET, TRIBUTE_IMAGE_MAX_BYTES } from "@/lib/constants";
import type { createServiceClient } from "@/lib/supabase/clients";
import { getSupabaseSecretKey } from "@/lib/supabase/env";
import { detectImageType } from "@/lib/validation";

type ServiceClient = NonNullable<ReturnType<typeof createServiceClient>>;

export type SubmitResult =
  | { ok: true }
  | { ok: false; status: number; message: string; fieldErrors?: Record<string, string> };

const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

export function clientIp(headers: Headers): string {
  return (
    headers.get("cf-connecting-ip") ||
    headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    headers.get("x-real-ip") ||
    "unknown"
  );
}

export function hashIp(ip: string): string {
  const salt = process.env.RATE_LIMIT_SALT || getSupabaseSecretKey() || "memorial";
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex");
}

/**
 * Spam traps: a hidden field humans never fill, and a minimum time on the form.
 * Returns "drop" for bots (respond with fake success), an error, or null to continue.
 */
export function checkSpamTraps(form: FormData): "drop" | SubmitResult | null {
  if (String(form.get("website") ?? "") !== "") return "drop";
  const startedAt = Number(form.get("startedAt"));
  if (!Number.isFinite(startedAt) || Date.now() - startedAt < MIN_FILL_SECONDS * 1000) {
    return { ok: false, status: 400, message: "That was very quick. Please take a moment and try again." };
  }
  return null;
}

export const NOT_CONFIGURED: SubmitResult = {
  ok: false,
  status: 503,
  message:
    "Submissions cannot be received just yet because the website is still being set up. Please try again soon.",
};

/** Per-IP (hashed) rate limit shared by tributes and photo sharing. Records the attempt. */
export async function checkRateLimit(db: ServiceClient, ip: string): Promise<SubmitResult | null> {
  const ipHash = hashIp(ip);
  const since = new Date(Date.now() - RATE_LIMIT.windowMinutes * 60_000).toISOString();
  const { count, error } = await db
    .from("submission_attempts")
    .select("id", { count: "exact", head: true })
    .eq("ip_hash", ipHash)
    .gte("created_at", since);
  if (error) {
    console.error("[submit:rate-limit]", error);
  } else if ((count ?? 0) >= RATE_LIMIT.maxSubmissions) {
    return {
      ok: false,
      status: 429,
      message: "We've received several submissions from you recently. Please try again in a little while.",
    };
  }
  await db.from("submission_attempts").insert({ ip_hash: ipHash });
  return null;
}

/** Verifies a photograph by its file signature and size. */
export async function readImage(
  file: File,
  field = "photo",
): Promise<{ bytes: Uint8Array; type: string } | SubmitResult> {
  if (file.size > TRIBUTE_IMAGE_MAX_BYTES) {
    return {
      ok: false,
      status: 413,
      message: "That photograph is too large. Please choose one under 4 MB.",
      fieldErrors: { [field]: "Please choose a photograph under 4 MB." },
    };
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = detectImageType(bytes);
  if (!type) {
    return {
      ok: false,
      status: 415,
      message: "Please attach a JPEG, PNG or WebP photograph.",
      fieldErrors: { [field]: "Please attach a JPEG, PNG or WebP photograph." },
    };
  }
  return { bytes, type };
}

/** Uploads to the private bucket under a random, unguessable path. */
export async function storePrivateImage(
  db: ServiceClient,
  image: { bytes: Uint8Array; type: string },
  folder: "submissions" | "photos",
): Promise<string | null> {
  const path = `${folder}/${new Date().toISOString().slice(0, 7)}/${randomUUID()}.${EXT[image.type]}`;
  const { error } = await db.storage
    .from(TRIBUTE_BUCKET)
    .upload(path, image.bytes, { contentType: image.type, upsert: false });
  if (error) {
    console.error("[submit:upload]", error);
    return null;
  }
  return path;
}

export function zodFieldErrors(issues: { path: PropertyKey[]; message: string }[]): Record<string, string> {
  const fieldErrors: Record<string, string> = {};
  for (const issue of issues) {
    const key = issue.path.map(String).join(".") || "form";
    fieldErrors[key] ??= issue.message;
  }
  return fieldErrors;
}
