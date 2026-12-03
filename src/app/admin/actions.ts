"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdminAction, UnauthorizedError } from "@/lib/auth";
import { GALLERY_BUCKET, TRIBUTE_BUCKET, TRIBUTE_STATUSES, isPublicImageRef } from "@/lib/constants";
import {
  adminTributeEditSchema,
  biographySectionSchema,
  galleryImageSchema,
  imageFieldSchema,
  legacyItemSchema,
  milestoneSchema,
  newGalleryImageSchema,
  photoReviewSchema,
  profileSchema,
} from "@/lib/validation";

export type ActionResult = { ok: true; message?: string } | { ok: false; message: string; fieldErrors?: Record<string, string> };

const uuid = z.uuid();

function refreshPublicSite() {
  revalidatePath("/", "layout");
}

async function run(fn: () => Promise<ActionResult>): Promise<ActionResult> {
  try {
    return await fn();
  } catch (e) {
    if (e instanceof UnauthorizedError) return { ok: false, message: e.message };
    if (e instanceof z.ZodError) {
      const fieldErrors: Record<string, string> = {};
      for (const i of e.issues) fieldErrors[String(i.path[0] ?? "form")] ??= i.message;
      return { ok: false, message: "Please check the highlighted fields.", fieldErrors };
    }
    console.error("[admin-action]", e);
    return { ok: false, message: "Something went wrong. Please try again." };
  }
}

function dbError(error: { message: string } | null, fallback = "The change could not be saved."): ActionResult | null {
  if (!error) return null;
  console.error("[admin-db]", error);
  return { ok: false, message: fallback };
}

/** Storage path inside the public gallery bucket, from its public URL. */
function galleryPathFromUrl(url: string | null): string | null {
  if (!url) return null;
  const marker = `/storage/v1/object/public/${GALLERY_BUCKET}/`;
  const i = url.indexOf(marker);
  return i >= 0 ? decodeURIComponent(url.slice(i + marker.length)) : null;
}

/**
 * Deletes an uploaded portrait/story/timeline/tribute photo that is no longer
 * used anywhere, so replaced photos don't keep using storage.
 */
async function removeIfOrphaned(db: Awaited<ReturnType<typeof requireAdminAction>>["db"], url: string | null | undefined) {
  const path = galleryPathFromUrl(url ?? null);
  if (!url || !path || !/^(portraits|story|timeline|tributes)\//.test(path)) return;
  const [g, p, b, t] = await Promise.all([
    db.from("gallery_images").select("id", { count: "exact", head: true }).eq("image_url", url),
    db.from("memorial_profile").select("id", { count: "exact", head: true }).or(`hero_image.eq."${url}",welcome_image.eq."${url}"`),
    db.from("biography_sections").select("id", { count: "exact", head: true }).eq("image_url", url),
    db.from("timeline_milestones").select("id", { count: "exact", head: true }).eq("image_url", url),
  ]);
  if ([g, p, b, t].some((r) => r.error || (r.count ?? 0) > 0)) return;
  await db.storage.from(GALLERY_BUCKET).remove([path]);
}

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------

export async function signOut(): Promise<void> {
  const { createSessionClient } = await import("@/lib/supabase/clients");
  const db = await createSessionClient();
  await db?.auth.signOut();
  revalidatePath("/admin", "layout");
  redirect("/admin/login");
}

// ---------------------------------------------------------------------------
// Tributes
// ---------------------------------------------------------------------------

export async function setTributeStatus(id: string, status: (typeof TRIBUTE_STATUSES)[number]) {
  return run(async () => {
    const { db } = await requireAdminAction();
    uuid.parse(id);
    z.enum(TRIBUTE_STATUSES).parse(status);
    const { error } = await db.from("tributes").update({ status }).eq("id", id);
    const err = dbError(error);
    if (err) return err;
    refreshPublicSite();
    return { ok: true, message: status === "approved" ? "Tribute approved and published." : status === "rejected" ? "Tribute rejected. It will not be shown." : "Tribute moved back to pending." };
  });
}

export async function setTributeFeatured(id: string, featured: boolean) {
  return run(async () => {
    const { db } = await requireAdminAction();
    uuid.parse(id);
    const { data } = await db.from("tributes").select("status").eq("id", id).maybeSingle();
    if (featured && data?.status !== "approved") {
      return { ok: false, message: "Only approved tributes can be featured." };
    }
    const { error } = await db.from("tributes").update({ is_featured: featured }).eq("id", id);
    const err = dbError(error);
    if (err) return err;
    refreshPublicSite();
    return { ok: true, message: featured ? "Tribute featured on the homepage." : "Tribute no longer featured." };
  });
}

/** Pins one approved tribute to the top of the homepage (unpinning any other). */
export async function setTributePinned(id: string, pinned: boolean) {
  return run(async () => {
    const { db } = await requireAdminAction();
    uuid.parse(id);
    if (pinned) {
      const { data } = await db.from("tributes").select("status").eq("id", id).maybeSingle();
      if (data?.status !== "approved") return { ok: false, message: "Only approved tributes can be pinned." };
      const { error: clearError } = await db.from("tributes").update({ is_pinned: false }).eq("is_pinned", true);
      if (clearError) return pinError(clearError);
    }
    const { error } = await db.from("tributes").update({ is_pinned: pinned }).eq("id", id);
    if (error) return pinError(error);
    refreshPublicSite();
    return { ok: true, message: pinned ? "Pinned to the top of the homepage." : "Unpinned." };
  });
}

function pinError(error: { message: string }): ActionResult {
  if (/is_pinned/.test(error.message)) {
    return {
      ok: false,
      message: "Pinning needs a quick database update: run supabase/migrations/20261203010000_pin_tribute.sql in the Supabase SQL Editor.",
    };
  }
  return dbError(error)!;
}

export async function updateTribute(input: unknown) {
  return run(async () => {
    const { db } = await requireAdminAction();
    const d = adminTributeEditSchema.parse(input);
    const { error } = await db
      .from("tributes")
      .update({
        contributor_name: d.contributorName,
        relationship: d.relationship,
        title: d.title,
        message: d.message,
        location: d.location,
      })
      .eq("id", d.id);
    const err = dbError(error);
    if (err) return err;
    refreshPublicSite();
    return { ok: true, message: "Tribute saved." };
  });
}

/** Deletes a tribute's photo file, wherever it is stored. */
async function removeTributeImageFile(db: Awaited<ReturnType<typeof requireAdminAction>>["db"], ref: string | null) {
  if (!ref) return;
  if (isPublicImageRef(ref)) {
    const path = galleryPathFromUrl(ref);
    if (path?.startsWith("tributes/")) await db.storage.from(GALLERY_BUCKET).remove([path]);
  } else {
    await db.storage.from(TRIBUTE_BUCKET).remove([ref]);
  }
}

export async function removeTributePhoto(id: string) {
  return run(async () => {
    const { db } = await requireAdminAction();
    uuid.parse(id);
    const { data } = await db.from("tributes").select("image_path").eq("id", id).maybeSingle();
    const { error } = await db.from("tributes").update({ image_path: null }).eq("id", id);
    const err = dbError(error);
    if (err) return err;
    await removeTributeImageFile(db, data?.image_path ?? null);
    refreshPublicSite();
    return { ok: true, message: "Photograph removed from this tribute." };
  });
}

/** Attaches (or replaces) a photograph the family uploaded from the dashboard. */
export async function setTributePhoto(id: string, url: string) {
  return run(async () => {
    const { db } = await requireAdminAction();
    uuid.parse(id);
    const value = z.url().max(2048).parse(url);
    if (galleryPathFromUrl(value) === null) return { ok: false, message: "Please upload the photograph from the dashboard." };
    const { data } = await db.from("tributes").select("image_path").eq("id", id).maybeSingle();
    const { error } = await db.from("tributes").update({ image_path: value }).eq("id", id);
    const err = dbError(error);
    if (err) return err;
    if (data?.image_path && data.image_path !== value) await removeTributeImageFile(db, data.image_path);
    refreshPublicSite();
    return { ok: true, message: data?.image_path ? "Photograph replaced." : "Photograph attached to this tribute." };
  });
}

export async function deleteTribute(id: string) {
  return run(async () => {
    const { db } = await requireAdminAction();
    uuid.parse(id);
    const { data } = await db.from("tributes").select("image_path").eq("id", id).maybeSingle();
    const { error } = await db.from("tributes").delete().eq("id", id);
    const err = dbError(error, "The tribute could not be deleted.");
    if (err) return err;
    await removeTributeImageFile(db, data?.image_path ?? null);
    refreshPublicSite();
    return { ok: true, message: "Tribute deleted permanently." };
  });
}

// ---------------------------------------------------------------------------
// Gallery
// ---------------------------------------------------------------------------

export async function addGalleryImages(items: unknown[]) {
  return run(async () => {
    const { db } = await requireAdminAction();
    const parsed = z.array(newGalleryImageSchema).min(1).max(100).parse(items);
    const { data: last } = await db
      .from("gallery_images")
      .select("display_order")
      .order("display_order", { ascending: false })
      .limit(1)
      .maybeSingle();
    const start = (last?.display_order ?? -1) + 1;
    const { error } = await db.from("gallery_images").insert(
      parsed.map((p, i) => ({
        image_url: p.imageUrl,
        storage_path: p.storagePath,
        caption: p.caption,
        category: p.category,
        image_date: p.imageDate,
        width: p.width,
        height: p.height,
        display_order: start + i,
      })),
    );
    const err = dbError(error, "The photographs were uploaded but could not be added to the gallery.");
    if (err) return err;
    refreshPublicSite();
    return { ok: true, message: `${parsed.length} photograph${parsed.length === 1 ? "" : "s"} added.` };
  });
}

export async function updateGalleryImage(input: unknown) {
  return run(async () => {
    const { db } = await requireAdminAction();
    const d = galleryImageSchema.parse(input);
    const { error } = await db
      .from("gallery_images")
      .update({ caption: d.caption, alt_text: d.altText, category: d.category, image_date: d.imageDate })
      .eq("id", d.id);
    const err = dbError(error);
    if (err) return err;
    refreshPublicSite();
    return { ok: true, message: "Photograph details saved." };
  });
}

/**
 * Swaps in a rotated/cropped version of a gallery photo (already uploaded by
 * the browser), updates any portrait slots that used the old file, and deletes
 * the old file from storage.
 */
export async function replaceGalleryImageFile(
  id: string,
  next: { imageUrl: string; storagePath: string; width: number | null; height: number | null },
) {
  return run(async () => {
    const { db } = await requireAdminAction();
    uuid.parse(id);
    const d = z
      .object({
        imageUrl: z.url().max(2048),
        storagePath: z.string().min(1).max(500),
        width: z.number().int().positive().nullable(),
        height: z.number().int().positive().nullable(),
      })
      .parse(next);
    const { data: old } = await db.from("gallery_images").select("image_url, storage_path").eq("id", id).maybeSingle();
    if (!old) return { ok: false, message: "This photograph no longer exists." };
    const { error } = await db
      .from("gallery_images")
      .update({ image_url: d.imageUrl, storage_path: d.storagePath, width: d.width, height: d.height })
      .eq("id", id);
    const err = dbError(error);
    if (err) return err;

    // Keep the homepage portraits pointing at the new version.
    const { data: p } = await db.from("memorial_profile").select("hero_image, welcome_image").eq("id", 1).maybeSingle();
    const patch: Record<string, string> = {};
    if (p?.hero_image === old.image_url) patch.hero_image = d.imageUrl;
    if (p?.welcome_image === old.image_url) patch.welcome_image = d.imageUrl;
    if (Object.keys(patch).length) await db.from("memorial_profile").update(patch).eq("id", 1);

    // Remove the old file (bundled /photos/ files stay with the site).
    const oldPath = old.storage_path ?? galleryPathFromUrl(old.image_url);
    if (oldPath && oldPath !== d.storagePath) await db.storage.from(GALLERY_BUCKET).remove([oldPath]);
    refreshPublicSite();
    return { ok: true, message: "Photograph updated." };
  });
}

export async function setGalleryFeatured(id: string, featured: boolean) {
  return run(async () => {
    const { db } = await requireAdminAction();
    uuid.parse(id);
    const { error } = await db.from("gallery_images").update({ is_featured: featured }).eq("id", id);
    const err = dbError(error);
    if (err) return err;
    refreshPublicSite();
    return { ok: true, message: featured ? "Photograph featured on the homepage." : "Photograph no longer featured." };
  });
}

export async function deleteGalleryImage(id: string) {
  return run(async () => {
    const { db } = await requireAdminAction();
    uuid.parse(id);
    const { data } = await db.from("gallery_images").select("image_url, storage_path").eq("id", id).maybeSingle();
    const { error } = await db.from("gallery_images").delete().eq("id", id);
    const err = dbError(error, "The photograph could not be deleted.");
    if (err) return err;
    if (data?.image_url) {
      // Clear any portrait slots that pointed at this photograph.
      const { data: p } = await db.from("memorial_profile").select("hero_image, welcome_image").eq("id", 1).maybeSingle();
      const patch: Record<string, null> = {};
      if (p?.hero_image === data.image_url) Object.assign(patch, { hero_image: null, hero_image_alt: null });
      if (p?.welcome_image === data.image_url) Object.assign(patch, { welcome_image: null, welcome_image_alt: null });
      if (Object.keys(patch).length) await db.from("memorial_profile").update(patch).eq("id", 1);
    }
    const path = data?.storage_path ?? galleryPathFromUrl(data?.image_url ?? null);
    if (path) await db.storage.from(GALLERY_BUCKET).remove([path]);
    refreshPublicSite();
    return { ok: true, message: "Photograph deleted." };
  });
}

const REORDERABLE = ["gallery_images", "timeline_milestones", "legacy_items", "biography_sections"] as const;

export async function reorderRows(table: (typeof REORDERABLE)[number], ids: string[]) {
  return run(async () => {
    const { db } = await requireAdminAction();
    z.enum(REORDERABLE).parse(table);
    z.array(uuid).max(1000).parse(ids);
    const results = await Promise.all(
      ids.map((id, i) => db.from(table).update({ display_order: i }).eq("id", id)),
    );
    const failed = results.find((r) => r.error);
    const err = dbError(failed?.error ?? null, "The new order could not be saved.");
    if (err) return err;
    refreshPublicSite();
    return { ok: true, message: "Order saved." };
  });
}

// ---------------------------------------------------------------------------
// Memorial profile & homepage content
// ---------------------------------------------------------------------------

export async function updateProfile(input: unknown) {
  return run(async () => {
    const { db } = await requireAdminAction();
    const d = profileSchema.parse(input);
    const { error } = await db
      .from("memorial_profile")
      .update({
        full_name: d.fullName,
        date_of_birth: d.dateOfBirth,
        date_of_passing: d.dateOfPassing,
        memorial_title: d.memorialTitle,
        tagline: d.tagline,
        introduction: d.introduction,
        welcome_heading: d.welcomeHeading,
        welcome_message: d.welcomeMessage,
        story_heading: d.storyHeading,
        story_preview: d.storyPreview,
        legacy_heading: d.legacyHeading,
        legacy_intro: d.legacyIntro,
        tribute_cta_heading: d.tributeCtaHeading,
        tribute_cta_message: d.tributeCtaMessage,
      })
      .eq("id", 1);
    const err = dbError(error);
    if (err) return err;
    refreshPublicSite();
    return { ok: true, message: "Memorial content saved." };
  });
}

export async function updateBiographyIntro(text: string) {
  return run(async () => {
    const { db } = await requireAdminAction();
    const value = z.string().max(20000).parse(text).trim();
    const { error } = await db.from("memorial_profile").update({ biography: value || null }).eq("id", 1);
    const err = dbError(error);
    if (err) return err;
    refreshPublicSite();
    return { ok: true, message: "Introduction saved." };
  });
}

export async function setProfileImage(input: unknown) {
  return run(async () => {
    const { db } = await requireAdminAction();
    const d = imageFieldSchema.parse(input);
    const { data: before } = await db.from("memorial_profile").select("hero_image, welcome_image").eq("id", 1).maybeSingle();
    const previous = d.field === "hero" ? before?.hero_image : before?.welcome_image;
    const patch =
      d.field === "hero"
        ? { hero_image: d.url, hero_image_alt: d.alt }
        : { welcome_image: d.url, welcome_image_alt: d.alt };
    const { error } = await db.from("memorial_profile").update(patch).eq("id", 1);
    const err = dbError(error);
    if (err) return err;
    if (previous && previous !== d.url) await removeIfOrphaned(db, previous);
    refreshPublicSite();
    return {
      ok: true,
      message: d.url
        ? d.field === "hero" ? "Hero portrait updated." : "Welcome photograph updated."
        : "Photograph removed.",
    };
  });
}

export async function setHeroFromGallery(id: string) {
  return run(async () => {
    const { db } = await requireAdminAction();
    uuid.parse(id);
    const { data } = await db.from("gallery_images").select("image_url, caption, alt_text").eq("id", id).maybeSingle();
    if (!data) return { ok: false, message: "Photograph not found." };
    const { error } = await db
      .from("memorial_profile")
      .update({ hero_image: data.image_url, hero_image_alt: data.alt_text ?? data.caption })
      .eq("id", 1);
    const err = dbError(error);
    if (err) return err;
    refreshPublicSite();
    return { ok: true, message: "Hero portrait updated. It is also used for social sharing previews." };
  });
}

// ---------------------------------------------------------------------------
// Biography sections
// ---------------------------------------------------------------------------

export async function updateBiographySection(input: unknown) {
  return run(async () => {
    const { db } = await requireAdminAction();
    const d = biographySectionSchema.parse(input);
    const { data: before } = await db.from("biography_sections").select("image_url").eq("id", d.id).maybeSingle();
    const { error } = await db
      .from("biography_sections")
      .update({
        title: d.title,
        body: d.body,
        image_url: d.imageUrl,
        image_alt: d.imageAlt,
        is_placeholder: d.isPlaceholder,
      })
      .eq("id", d.id);
    const err = dbError(error);
    if (err) return err;
    if (before?.image_url && before.image_url !== d.imageUrl) await removeIfOrphaned(db, before.image_url);
    refreshPublicSite();
    return { ok: true, message: `“${d.title}” saved.` };
  });
}

// ---------------------------------------------------------------------------
// Legacy items
// ---------------------------------------------------------------------------

export async function saveLegacyItem(input: unknown) {
  return run(async () => {
    const { db } = await requireAdminAction();
    const d = legacyItemSchema.parse(input);
    const row = { title: d.title, description: d.description, is_placeholder: d.isPlaceholder };
    let error;
    if (d.id) {
      ({ error } = await db.from("legacy_items").update(row).eq("id", d.id));
    } else {
      const { count } = await db.from("legacy_items").select("id", { count: "exact", head: true });
      ({ error } = await db.from("legacy_items").insert({ ...row, display_order: count ?? 0 }));
    }
    const err = dbError(error);
    if (err) return err;
    refreshPublicSite();
    return { ok: true, message: d.id ? "Saved." : "Added." };
  });
}

export async function deleteLegacyItem(id: string) {
  return run(async () => {
    const { db } = await requireAdminAction();
    uuid.parse(id);
    const { error } = await db.from("legacy_items").delete().eq("id", id);
    const err = dbError(error, "Could not delete.");
    if (err) return err;
    refreshPublicSite();
    return { ok: true, message: "Deleted." };
  });
}

// ---------------------------------------------------------------------------
// Timeline
// ---------------------------------------------------------------------------

export async function saveMilestone(input: unknown) {
  return run(async () => {
    const { db } = await requireAdminAction();
    const d = milestoneSchema.parse(input);
    const row = {
      year: d.year,
      title: d.title,
      description: d.description,
      image_url: d.imageUrl,
      category: d.category,
      is_placeholder: d.isPlaceholder,
    };
    let error;
    const before = d.id
      ? (await db.from("timeline_milestones").select("image_url").eq("id", d.id).maybeSingle()).data
      : null;
    if (d.id) {
      ({ error } = await db.from("timeline_milestones").update(row).eq("id", d.id));
    } else {
      const { count } = await db.from("timeline_milestones").select("id", { count: "exact", head: true });
      ({ error } = await db.from("timeline_milestones").insert({ ...row, display_order: count ?? 0 }));
    }
    const err = dbError(error);
    if (err) return err;
    if (before?.image_url && before.image_url !== d.imageUrl) await removeIfOrphaned(db, before.image_url);
    refreshPublicSite();
    return { ok: true, message: d.id ? "Milestone saved." : "Milestone added." };
  });
}

export async function deleteMilestone(id: string) {
  return run(async () => {
    const { db } = await requireAdminAction();
    uuid.parse(id);
    const { error } = await db.from("timeline_milestones").delete().eq("id", id);
    const err = dbError(error, "Could not delete the milestone.");
    if (err) return err;
    refreshPublicSite();
    return { ok: true, message: "Milestone deleted." };
  });
}

// ---------------------------------------------------------------------------
// Photographs shared by visitors
// ---------------------------------------------------------------------------

/**
 * Approves a shared photograph: copies it from the private bucket into the
 * public gallery bucket, creates the gallery entry, and marks it approved.
 */
export async function approvePhotoSubmission(input: unknown) {
  return run(async () => {
    const { db } = await requireAdminAction();
    const d = photoReviewSchema.parse(input);
    const { data: sub } = await db.from("photo_submissions").select("*").eq("id", d.id).maybeSingle();
    if (!sub) return { ok: false, message: "This photograph no longer exists." };
    if (sub.status === "approved") return { ok: false, message: "This photograph is already in the gallery." };

    const { data: blob, error: dlError } = await db.storage.from(TRIBUTE_BUCKET).download(sub.image_path);
    if (dlError || !blob) return dbError(dlError ?? { message: "missing" }, "The photograph file could not be read.")!;
    const ext = sub.image_path.split(".").pop() ?? "jpg";
    const path = `gallery/shared-${new Date().toISOString().slice(0, 10)}-${crypto.randomUUID()}.${ext}`;
    const { error: upError } = await db.storage
      .from(GALLERY_BUCKET)
      .upload(path, blob, { contentType: blob.type || `image/${ext === "jpg" ? "jpeg" : ext}`, upsert: false });
    if (upError) return dbError(upError, "The photograph could not be added to the gallery.")!;
    const imageUrl = db.storage.from(GALLERY_BUCKET).getPublicUrl(path).data.publicUrl;

    const { data: last } = await db
      .from("gallery_images")
      .select("display_order")
      .order("display_order", { ascending: false })
      .limit(1)
      .maybeSingle();
    const { data: image, error: insError } = await db
      .from("gallery_images")
      .insert({
        image_url: imageUrl,
        storage_path: path,
        caption: d.title,
        image_date: d.imageDate,
        category: d.category,
        width: sub.width,
        height: sub.height,
        contributed_by: d.credit ? sub.contributor_name : null,
        display_order: (last?.display_order ?? -1) + 1,
      })
      .select("id")
      .single();
    if (insError || !image) {
      await db.storage.from(GALLERY_BUCKET).remove([path]);
      return dbError(insError ?? { message: "insert" }, "The photograph could not be added to the gallery.")!;
    }

    await db
      .from("photo_submissions")
      .update({ status: "approved", gallery_image_id: image.id, title: d.title, image_date: d.imageDate })
      .eq("id", d.id);
    // The private copy is no longer needed.
    await db.storage.from(TRIBUTE_BUCKET).remove([sub.image_path]);
    refreshPublicSite();
    return { ok: true, message: "Approved and added to the gallery." };
  });
}

export async function setPhotoSubmissionStatus(id: string, status: "pending" | "rejected") {
  return run(async () => {
    const { db } = await requireAdminAction();
    uuid.parse(id);
    z.enum(["pending", "rejected"]).parse(status);
    const { data: sub } = await db.from("photo_submissions").select("status").eq("id", id).maybeSingle();
    if (sub?.status === "approved") {
      return { ok: false, message: "This photograph is already in the gallery. Remove it from the Gallery page instead." };
    }
    const { error } = await db.from("photo_submissions").update({ status }).eq("id", id);
    const err = dbError(error);
    if (err) return err;
    return { ok: true, message: status === "rejected" ? "Photograph declined. It will not be shown." : "Moved back to pending." };
  });
}

export async function deletePhotoSubmission(id: string) {
  return run(async () => {
    const { db } = await requireAdminAction();
    uuid.parse(id);
    const { data: sub } = await db.from("photo_submissions").select("image_path, status").eq("id", id).maybeSingle();
    const { error } = await db.from("photo_submissions").delete().eq("id", id);
    const err = dbError(error, "The submission could not be deleted.");
    if (err) return err;
    if (sub?.image_path && sub.status !== "approved") {
      await db.storage.from(TRIBUTE_BUCKET).remove([sub.image_path]);
    }
    return {
      ok: true,
      message:
        sub?.status === "approved"
          ? "Submission record deleted. The photograph stays in the gallery."
          : "Submission deleted permanently.",
    };
  });
}
