import "server-only";

import { createHash, randomUUID } from "node:crypto";
import {
  MIN_FILL_SECONDS,
  RATE_LIMIT,
  TRIBUTE_BUCKET,
  TRIBUTE_IMAGE_MAX_BYTES,
} from "@/lib/constants";
import { createServiceClient } from "@/lib/supabase/clients";
import { detectImageType, looksLikeSpam, tributeSchema } from "@/lib/validation";

export type SubmitResult =
  | { ok: true }
  | { ok: false; status: number; message: string; fieldErrors?: Record<string, string> };

const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

function hashIp(ip: string): string {
  const salt = process.env.RATE_LIMIT_SALT || process.env.SUPABASE_SERVICE_ROLE_KEY || "memorial";
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex");
}

export function clientIp(headers: Headers): string {
  return (
    headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    headers.get("x-real-ip") ||
    "unknown"
  );
}

/**
 * Validates and stores a tribute submitted from the public form. Every
 * submission is stored as `pending`; nothing is ever published automatically.
 */
export async function submitTribute(form: FormData, ip: string): Promise<SubmitResult> {
  // Spam traps: a hidden field humans never fill, and a minimum time on the form.
  if (String(form.get("website") ?? "") !== "") {
    return { ok: true }; // Pretend success so bots learn nothing.
  }
  const startedAt = Number(form.get("startedAt"));
  if (!Number.isFinite(startedAt) || Date.now() - startedAt < MIN_FILL_SECONDS * 1000) {
    return {
      ok: false,
      status: 400,
      message: "That was very quick. Please take a moment and try again.",
    };
  }

  const parsed = tributeSchema.safeParse({
    contributorName: form.get("contributorName") ?? "",
    relationship: form.get("relationship") ?? "",
    email: form.get("email") ?? "",
    title: form.get("title") ?? "",
    message: form.get("message") ?? "",
    location: form.get("location") ?? "",
  });
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      fieldErrors[key] ??= issue.message;
    }
    return { ok: false, status: 422, message: "Please check the highlighted fields.", fieldErrors };
  }
  if (looksLikeSpam(parsed.data.message)) {
    return {
      ok: false,
      status: 422,
      message: "Your tribute contains too many links. Please remove some and try again.",
      fieldErrors: { message: "Please include no more than three links." },
    };
  }

  const db = createServiceClient();
  if (!db) {
    return {
      ok: false,
      status: 503,
      message:
        "Tributes cannot be received just yet because the website is still being set up. Please try again soon.",
    };
  }

  // Rate limiting per hashed IP address.
  const ipHash = hashIp(ip);
  const since = new Date(Date.now() - RATE_LIMIT.windowMinutes * 60_000).toISOString();
  const { count, error: countError } = await db
    .from("submission_attempts")
    .select("id", { count: "exact", head: true })
    .eq("ip_hash", ipHash)
    .gte("created_at", since);
  if (countError) {
    console.error("[tribute:rate-limit]", countError);
  } else if ((count ?? 0) >= RATE_LIMIT.maxSubmissions) {
    return {
      ok: false,
      status: 429,
      message: "We've received several tributes from you recently. Please try again in a little while.",
    };
  }
  await db.from("submission_attempts").insert({ ip_hash: ipHash });

  // Optional photograph.
  let imagePath: string | null = null;
  const photo = form.get("photo");
  if (photo instanceof File && photo.size > 0) {
    if (photo.size > TRIBUTE_IMAGE_MAX_BYTES) {
      return {
        ok: false,
        status: 413,
        message: "That photograph is too large. Please choose one under 4 MB.",
        fieldErrors: { photo: "Please choose a photograph under 4 MB." },
      };
    }
    const bytes = new Uint8Array(await photo.arrayBuffer());
    const type = detectImageType(bytes);
    if (!type) {
      return {
        ok: false,
        status: 415,
        message: "Please attach a JPEG, PNG or WebP photograph.",
        fieldErrors: { photo: "Please attach a JPEG, PNG or WebP photograph." },
      };
    }
    imagePath = `submissions/${new Date().toISOString().slice(0, 7)}/${randomUUID()}.${EXT[type]}`;
    const { error } = await db.storage
      .from(TRIBUTE_BUCKET)
      .upload(imagePath, bytes, { contentType: type, upsert: false });
    if (error) {
      console.error("[tribute:upload]", error);
      return {
        ok: false,
        status: 500,
        message: "We couldn't save your photograph. Please try again, or submit without it.",
      };
    }
  }

  const d = parsed.data;
  const { error } = await db.from("tributes").insert({
    contributor_name: d.contributorName,
    relationship: d.relationship,
    email_private: d.email,
    title: d.title,
    message: d.message,
    location: d.location,
    image_path: imagePath,
    status: "pending",
    is_featured: false,
  });
  if (error) {
    console.error("[tribute:insert]", error);
    if (imagePath) await db.storage.from(TRIBUTE_BUCKET).remove([imagePath]);
    return {
      ok: false,
      status: 500,
      message: "Something went wrong while saving your tribute. Please try again.",
    };
  }
  return { ok: true };
}
