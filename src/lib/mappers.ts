/* Row (snake_case) → app (camelCase) mappers. Shared by public and admin reads. */
import type { GalleryCategory, Relationship, TributeStatus } from "@/lib/constants";
import type {
  AdminTribute,
  BiographySection,
  GalleryImage,
  LegacyItem,
  MemorialProfile,
  PublicTribute,
  TimelineMilestone,
} from "@/lib/types";

/* eslint-disable @typescript-eslint/no-explicit-any */
type Row = Record<string, any>;

export const PUBLIC_TRIBUTE_COLUMNS =
  "id, contributor_name, relationship, title, message, image_path, location, is_featured, created_at";

export const toProfile = (r: Row): MemorialProfile => ({
  fullName: r.full_name,
  dateOfBirth: r.date_of_birth,
  dateOfPassing: r.date_of_passing,
  memorialTitle: r.memorial_title,
  tagline: r.tagline,
  introduction: r.introduction,
  welcomeHeading: r.welcome_heading,
  welcomeMessage: r.welcome_message,
  storyHeading: r.story_heading,
  storyPreview: r.story_preview,
  legacyHeading: r.legacy_heading,
  legacyIntro: r.legacy_intro,
  tributeCtaHeading: r.tribute_cta_heading,
  tributeCtaMessage: r.tribute_cta_message,
  biography: r.biography ?? null,
  heroImage: r.hero_image ?? null,
  heroImageAlt: r.hero_image_alt ?? null,
  welcomeImage: r.welcome_image ?? null,
  welcomeImageAlt: r.welcome_image_alt ?? null,
  updatedAt: r.updated_at ?? null,
});

export const toBiography = (r: Row): BiographySection => ({
  id: r.id,
  slug: r.slug,
  title: r.title,
  body: r.body ?? "",
  imageUrl: r.image_url ?? null,
  imageAlt: r.image_alt ?? null,
  displayOrder: r.display_order,
  isPlaceholder: r.is_placeholder,
});

export const toLegacy = (r: Row): LegacyItem => ({
  id: r.id,
  title: r.title,
  description: r.description ?? "",
  displayOrder: r.display_order,
  isPlaceholder: r.is_placeholder,
});

export const toMilestone = (r: Row): TimelineMilestone => ({
  id: r.id,
  year: r.year,
  title: r.title,
  description: r.description ?? "",
  imageUrl: r.image_url ?? null,
  category: r.category ?? null,
  displayOrder: r.display_order,
  isPlaceholder: r.is_placeholder,
});

export const toGalleryImage = (r: Row): GalleryImage => ({
  id: r.id,
  imageUrl: r.image_url,
  storagePath: r.storage_path ?? null,
  caption: r.caption ?? null,
  altText: r.alt_text ?? null,
  category: r.category as GalleryCategory,
  imageDate: r.image_date ?? null,
  width: r.width ?? null,
  height: r.height ?? null,
  displayOrder: r.display_order,
  isFeatured: r.is_featured,
  contributedBy: r.contributed_by ?? null,
});

export const toPublicTribute = (r: Row, imageUrl: string | null = null): PublicTribute => ({
  id: r.id,
  contributorName: r.contributor_name,
  relationship: r.relationship as Relationship,
  title: r.title ?? null,
  message: r.message,
  imageUrl,
  location: r.location ?? null,
  isFeatured: r.is_featured,
  createdAt: r.created_at,
});

export const toAdminTribute = (r: Row, imageUrl: string | null = null): AdminTribute => ({
  ...toPublicTribute(r, imageUrl),
  email: r.email_private ?? null,
  imagePath: r.image_path ?? null,
  status: r.status as TributeStatus,
  isPinned: r.is_pinned ?? false,
  updatedAt: r.updated_at,
});
