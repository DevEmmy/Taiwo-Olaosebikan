import "server-only";

import { TRIBUTE_BUCKET } from "@/lib/constants";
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
import { looksLikeSpam, tributeSchema } from "@/lib/validation";

export { clientIp, type SubmitResult } from "@/lib/submission-guards";

/**
 * Validates and stores a tribute submitted from the public form. Every
 * submission is stored as `pending`; nothing is ever published automatically.
 */
export async function submitTribute(form: FormData, ip: string): Promise<SubmitResult> {
  const trap = checkSpamTraps(form);
  if (trap === "drop") return { ok: true }; // Pretend success so bots learn nothing.
  if (trap) return trap;

  const parsed = tributeSchema.safeParse({
    contributorName: form.get("contributorName") ?? "",
    relationship: form.get("relationship") ?? "",
    email: form.get("email") ?? "",
    title: form.get("title") ?? "",
    message: form.get("message") ?? "",
    location: form.get("location") ?? "",
  });
  if (!parsed.success) {
    return {
      ok: false,
      status: 422,
      message: "Please check the highlighted fields.",
      fieldErrors: zodFieldErrors(parsed.error.issues),
    };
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
  if (!db) return NOT_CONFIGURED;

  const limited = await checkRateLimit(db, ip);
  if (limited) return limited;

  // Optional photograph.
  let imagePath: string | null = null;
  const photo = form.get("photo");
  if (photo instanceof File && photo.size > 0) {
    const image = await readImage(photo);
    if ("ok" in image) return image;
    imagePath = await storePrivateImage(db, image, "submissions");
    if (!imagePath) {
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
