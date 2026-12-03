import type { GalleryCategory, Relationship, TributeStatus } from "@/lib/constants";

export type MemorialProfile = {
  fullName: string;
  dateOfBirth: string; // ISO yyyy-mm-dd
  dateOfPassing: string;
  memorialTitle: string;
  tagline: string;
  introduction: string;
  welcomeHeading: string;
  welcomeMessage: string;
  storyHeading: string;
  storyPreview: string;
  legacyHeading: string;
  legacyIntro: string;
  tributeCtaHeading: string;
  tributeCtaMessage: string;
  biography: string | null;
  heroImage: string | null;
  heroImageAlt: string | null;
  welcomeImage: string | null;
  welcomeImageAlt: string | null;
  updatedAt: string | null;
};

export type BiographySection = {
  id: string;
  slug: string;
  title: string;
  body: string;
  imageUrl: string | null;
  imageAlt: string | null;
  displayOrder: number;
  isPlaceholder: boolean;
};

export type LegacyItem = {
  id: string;
  title: string;
  description: string;
  displayOrder: number;
  isPlaceholder: boolean;
};

export type TimelineMilestone = {
  id: string;
  year: string;
  title: string;
  description: string;
  imageUrl: string | null;
  category: string | null;
  displayOrder: number;
  isPlaceholder: boolean;
};

export type GalleryImage = {
  id: string;
  imageUrl: string;
  storagePath: string | null;
  caption: string | null;
  altText: string | null;
  category: GalleryCategory;
  imageDate: string | null;
  width: number | null;
  height: number | null;
  displayOrder: number;
  isFeatured: boolean;
  /** Name of the visitor who shared it, for photos approved from submissions. */
  contributedBy: string | null;
};

/** A tribute as the public may see it — never includes contributor email. */
export type PublicTribute = {
  id: string;
  contributorName: string;
  relationship: Relationship;
  title: string | null;
  message: string;
  imageUrl: string | null;
  location: string | null;
  isFeatured: boolean;
  createdAt: string;
};

export type AdminTribute = PublicTribute & {
  email: string | null;
  imagePath: string | null;
  status: TributeStatus;
  /** Shown first on the homepage (only one at a time). */
  isPinned: boolean;
  updatedAt: string;
};
