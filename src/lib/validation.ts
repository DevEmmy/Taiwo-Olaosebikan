import { z } from "zod";
import {
  GALLERY_CATEGORY_VALUES,
  PHOTO_TITLE_MAX,
  RELATIONSHIP_VALUES,
  TRIBUTE_LIMITS as L,
} from "@/lib/constants";

/** Trim, collapse runs of blank lines, and strip control characters. */
export function cleanText(value: string): string {
  return value
     
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/\r\n?/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

const text = (max: number) =>
  z
    .string()
    .transform(cleanText)
    .pipe(z.string().max(max, `Please keep this under ${max} characters.`));

const optionalText = (max: number) =>
  z
    .string()
    .optional()
    .transform((v) => (v ? cleanText(v) : ""))
    .pipe(z.string().max(max, `Please keep this under ${max} characters.`))
    .transform((v) => (v === "" ? null : v));

export const tributeSchema = z.object({
  contributorName: text(L.nameMax).pipe(
    z.string().min(L.nameMin, "Please tell us your full name."),
  ),
  relationship: z.enum(RELATIONSHIP_VALUES, {
    error: "Please choose how you knew him.",
  }),
  email: z
    .string()
    .optional()
    .transform((v) => (v ?? "").trim())
    .pipe(
      z.union([
        z.literal(""),
        z.email("Please enter a valid email address, or leave it blank.").max(L.emailMax),
      ]),
    )
    .transform((v) => (v === "" ? null : v.toLowerCase())),
  title: optionalText(L.titleMax),
  message: text(L.messageMax).pipe(
    z.string().min(L.messageMin, `Please write at least ${L.messageMin} characters.`),
  ),
  location: optionalText(L.locationMax),
});

export type TributeInput = z.input<typeof tributeSchema>;

/** Who is sharing photographs (the photos themselves are validated separately). */
export const photoContributorSchema = tributeSchema.pick({
  contributorName: true,
  relationship: true,
  email: true,
});

/** Title and optional date for one shared photograph. */
export const photoItemSchema = z.object({
  title: text(PHOTO_TITLE_MAX).pipe(z.string().min(1, "Please give this photograph a title.")),
  imageDate: optionalText(60),
});

/** Admin review of a shared photograph before it goes into the gallery. */
export const photoReviewSchema = z.object({
  id: z.uuid(),
  title: text(PHOTO_TITLE_MAX).pipe(z.string().min(1, "A title is required.")),
  imageDate: optionalText(60),
  category: z.enum(GALLERY_CATEGORY_VALUES),
  credit: z.boolean(),
});
export type TributeData = z.output<typeof tributeSchema>;

/** Heuristic spam signals beyond the honeypot and timing checks. */
export function looksLikeSpam(message: string): boolean {
  const links = message.match(/https?:\/\/|www\./gi)?.length ?? 0;
  return links > 3;
}

/** Image signature check — the declared MIME type alone is not trusted. */
export function detectImageType(bytes: Uint8Array): "image/jpeg" | "image/png" | "image/webp" | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 &&
    bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a
  ) {
    return "image/png";
  }
  if (
    bytes.length >= 12 &&
    String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
    String.fromCharCode(...bytes.slice(8, 12)) === "WEBP"
  ) {
    return "image/webp";
  }
  return null;
}

// ---------------------------------------------------------------------------
// Admin content schemas
// ---------------------------------------------------------------------------

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use the format YYYY-MM-DD.");
const required = (label: string, max = 4000) =>
  text(max).pipe(z.string().min(1, `${label} is required.`));
const url = z
  .string()
  .optional()
  .transform((v) => (v ?? "").trim())
  // Full URLs (Supabase Storage) or site paths for photos bundled with the site (/photos/…).
  .pipe(z.union([z.literal(""), z.url().max(2048), z.string().regex(/^\/[\w\-./]+$/, "Invalid image path.")]))
  .transform((v) => (v === "" ? null : v));

export const profileSchema = z
  .object({
    fullName: required("Full name", 160),
    dateOfBirth: isoDate,
    dateOfPassing: isoDate,
    memorialTitle: required("Memorial title", 160),
    tagline: required("Tagline", 300),
    introduction: required("Introduction"),
    welcomeHeading: required("Welcome heading", 200),
    welcomeMessage: required("Welcome message", 6000),
    storyHeading: required("Story heading", 200),
    storyPreview: required("Story preview"),
    legacyHeading: required("Legacy heading", 200),
    legacyIntro: required("Legacy introduction"),
    tributeCtaHeading: required("Tribute invitation heading", 200),
    tributeCtaMessage: required("Tribute invitation message"),
  })
  .refine((v) => v.dateOfPassing >= v.dateOfBirth, {
    path: ["dateOfPassing"],
    message: "Date of passing must be after date of birth.",
  });

export const imageFieldSchema = z.object({
  field: z.enum(["hero", "welcome"]),
  url,
  alt: optionalText(300),
});

export const biographySectionSchema = z.object({
  id: z.uuid(),
  title: required("Title", 160),
  body: text(20000),
  imageUrl: url,
  imageAlt: optionalText(300),
  isPlaceholder: z.boolean(),
});

export const legacyItemSchema = z.object({
  id: z.uuid().optional(),
  title: required("Title", 160),
  description: text(2000),
  isPlaceholder: z.boolean(),
});

export const milestoneSchema = z.object({
  id: z.uuid().optional(),
  year: required("Year or date", 40),
  title: required("Title", 160),
  description: text(4000),
  imageUrl: url,
  category: optionalText(80),
  isPlaceholder: z.boolean(),
});

export const galleryImageSchema = z.object({
  id: z.uuid(),
  caption: optionalText(500),
  altText: optionalText(300),
  category: z.enum(GALLERY_CATEGORY_VALUES),
  imageDate: optionalText(60),
});

export const newGalleryImageSchema = z.object({
  imageUrl: z.url(),
  storagePath: z.string().min(1).max(500),
  caption: optionalText(500),
  category: z.enum(GALLERY_CATEGORY_VALUES),
  imageDate: optionalText(60),
  width: z.number().int().positive().nullable(),
  height: z.number().int().positive().nullable(),
});

export const adminTributeEditSchema = z.object({
  id: z.uuid(),
  contributorName: tributeSchema.shape.contributorName,
  relationship: tributeSchema.shape.relationship,
  title: tributeSchema.shape.title,
  message: tributeSchema.shape.message,
  location: tributeSchema.shape.location,
});
