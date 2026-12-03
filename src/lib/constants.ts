export const RELATIONSHIPS = [
  { value: "son", label: "Son" },
  { value: "daughter", label: "Daughter" },
  { value: "spouse", label: "Spouse" },
  { value: "relative", label: "Relative" },
  { value: "friend", label: "Friend" },
  { value: "colleague", label: "Colleague" },
  { value: "neighbour", label: "Neighbour" },
  { value: "church-member", label: "Church Member" },
  { value: "other", label: "Other" },
] as const;

export type Relationship = (typeof RELATIONSHIPS)[number]["value"];
export const RELATIONSHIP_VALUES = RELATIONSHIPS.map((r) => r.value) as [
  Relationship,
  ...Relationship[],
];

export function relationshipLabel(value: string): string {
  return RELATIONSHIPS.find((r) => r.value === value)?.label ?? "Friend";
}

export const GALLERY_CATEGORIES = [
  { value: "early-life", label: "Early Life" },
  { value: "youth-education", label: "Youth and Education" },
  { value: "family", label: "Family" },
  { value: "career", label: "Career" },
  { value: "friends-community", label: "Friends and Community" },
  { value: "celebrations", label: "Celebrations" },
  { value: "later-years", label: "Later Years" },
  { value: "other-memories", label: "Other Memories" },
] as const;

export type GalleryCategory = (typeof GALLERY_CATEGORIES)[number]["value"];
export const GALLERY_CATEGORY_VALUES = GALLERY_CATEGORIES.map((c) => c.value) as [
  GalleryCategory,
  ...GalleryCategory[],
];

export function galleryCategoryLabel(value: string): string {
  return GALLERY_CATEGORIES.find((c) => c.value === value)?.label ?? "Other Memories";
}

export const TRIBUTE_STATUSES = ["pending", "approved", "rejected"] as const;
export type TributeStatus = (typeof TRIBUTE_STATUSES)[number];

export const TRIBUTE_LIMITS = {
  nameMin: 2,
  nameMax: 120,
  titleMax: 160,
  messageMin: 20,
  messageMax: 8000,
  locationMax: 120,
  emailMax: 254,
} as const;

/** Tribute photos are resized in the browser before upload; this is the hard server cap. */
export const TRIBUTE_IMAGE_MAX_BYTES = 4 * 1024 * 1024;
export const GALLERY_IMAGE_MAX_BYTES = 15 * 1024 * 1024;
export const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

/**
 * Tribute photos are either a path in the private bucket (visitor uploads,
 * shown via signed URLs) or a public URL (photos the family attached).
 */
export function isPublicImageRef(ref: string): boolean {
  return ref.startsWith("http") || ref.startsWith("/");
}

export const RATE_LIMIT = { maxSubmissions: 5, windowMinutes: 60 } as const;
export const MIN_FILL_SECONDS = 4;

export const TRIBUTES_PAGE_SIZE = 9;

/** Most photographs a visitor can share in one go. */
export const PHOTO_SHARE_MAX = 10;
export const PHOTO_TITLE_MAX = 120;

/** Public bucket for gallery, portrait and biography photos. */
export const GALLERY_BUCKET = "gallery";
/**
 * Private bucket for everything visitors upload (tribute photos under
 * `submissions/`, shared photographs under `photos/`). Approved tribute photos
 * are shown through signed URLs; approved shared photos are copied to the
 * public gallery bucket.
 */
export const TRIBUTE_BUCKET = "tribute-photos";
