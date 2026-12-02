import "server-only";

import { randomUUID } from "node:crypto";
import { PHOTO_SHARE_MAX, TRIBUTE_BUCKET } from "@/lib/constants";
import {
  NOT_CONFIGURED,
  checkRateLimit,
  checkSpamTraps,
  readImage,
  storePrivateImage,
  zodFieldErrors,
  type SubmitResult,
} from "@/lib/submission-guards";
import { createServiceClient } from "@/lib/supabase/clients";
import { photoContributorSchema, photoItemSchema } from "@/lib/validation";

function positiveInt(v: FormDataEntryValue | null): number | null {
  const n = Number(v);
  return Number.isInteger(n) && n > 0 && n < 100_000 ? n : null;
}

/**
 * Stores photographs shared from the public "Share Photographs" page.
 *
 * Form fields: contributorName, relationship, email, startedAt, website
 * (honeypot), and for each photo i = 0…9: photo-i, title-i, date-i,
 * width-i, height-i. Everything is stored privately as `pending`; the family
 * approves each photograph into the gallery.
 */
export async function submitPhotos(form: FormData, ip: string): Promise<SubmitResult> {
  const trap = checkSpamTraps(form);
  if (trap === "drop") return { ok: true };
  if (trap) return trap;

  const contributor = photoContributorSchema.safeParse({
    contributorName: form.get("contributorName") ?? "",
    relationship: form.get("relationship") ?? "",
    email: form.get("email") ?? "",
  });

  // Gather photos in index order.
  const items: { index: number; file: File; title: unknown; imageDate: unknown }[] = [];
  for (let i = 0; i < PHOTO_SHARE_MAX + 1; i++) {
    const file = form.get(`photo-${i}`);
    if (file instanceof File && file.size > 0) {
      items.push({ index: i, file, title: form.get(`title-${i}`) ?? "", imageDate: form.get(`date-${i}`) ?? "" });
    }
  }

  const fieldErrors: Record<string, string> = contributor.success
    ? {}
    : zodFieldErrors(contributor.error.issues);
  if (items.length === 0) fieldErrors.photos = "Please add at least one photograph.";
  if (items.length > PHOTO_SHARE_MAX) fieldErrors.photos = `Please share up to ${PHOTO_SHARE_MAX} photographs at a time.`;

  const parsedItems = items.map((item) => ({ item, parsed: photoItemSchema.safeParse(item) }));
  for (const { item, parsed } of parsedItems) {
    if (!parsed.success) {
      for (const [k, v] of Object.entries(zodFieldErrors(parsed.error.issues))) {
        fieldErrors[`${k === "imageDate" ? "date" : k}-${item.index}`] ??= v;
      }
    }
  }
  if (Object.keys(fieldErrors).length || !contributor.success) {
    return { ok: false, status: 422, message: "Please check the highlighted fields.", fieldErrors };
  }

  const db = createServiceClient();
  if (!db) return NOT_CONFIGURED;

  const limited = await checkRateLimit(db, ip);
  if (limited) return limited;

  // Verify every file before storing any of them.
  const images = [];
  for (const { item } of parsedItems) {
    const image = await readImage(item.file, `photo-${item.index}`);
    if ("ok" in image) return image;
    images.push(image);
  }

  const batchId = randomUUID();
  const stored: string[] = [];
  const rows = [];
  for (let n = 0; n < parsedItems.length; n++) {
    const { item, parsed } = parsedItems[n];
    const path = await storePrivateImage(db, images[n], "photos");
    if (!path) {
      if (stored.length) await db.storage.from(TRIBUTE_BUCKET).remove(stored);
      return { ok: false, status: 500, message: "We couldn't save your photographs. Please try again." };
    }
    stored.push(path);
    const d = parsed.data!;
    rows.push({
      batch_id: batchId,
      contributor_name: contributor.data.contributorName,
      relationship: contributor.data.relationship,
      email_private: contributor.data.email,
      title: d.title,
      image_date: d.imageDate,
      image_path: path,
      width: positiveInt(form.get(`width-${item.index}`)),
      height: positiveInt(form.get(`height-${item.index}`)),
      status: "pending",
    });
  }

  const { error } = await db.from("photo_submissions").insert(rows);
  if (error) {
    console.error("[photos:insert]", error);
    await db.storage.from(TRIBUTE_BUCKET).remove(stored);
    return { ok: false, status: 500, message: "Something went wrong while saving your photographs. Please try again." };
  }
  return { ok: true };
}
