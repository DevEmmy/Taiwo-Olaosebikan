/**
 * Default content.
 *
 * Everything here mirrors `supabase/seed.sql`. It is used:
 *   1. as the seed for a fresh database, and
 *   2. as a fallback so the site renders before Supabase is configured.
 *
 * Only details provided by the family are stated as fact. Every other entry is
 * flagged `isPlaceholder: true` and is presented publicly as "still being
 * gathered" — never as biography.
 */

import type {
  BiographySection,
  GalleryImage,
  LegacyItem,
  MemorialProfile,
  TimelineMilestone,
} from "@/lib/types";

export const defaultProfile: MemorialProfile = {
  fullName: "Olaosebikan Taiwo",
  dateOfBirth: "1962-10-29",
  dateOfPassing: "2026-11-29",
  memorialTitle: "A Life of Love and Legacy",
  tagline: "Forever remembered. Deeply loved. Never forgotten.",
  introduction:
    "Some lives leave footprints that time can never erase. Though your presence is no longer beside us, the love you gave, the lessons you taught, and the memories we shared will remain with us forever.",
  welcomeHeading: "A life worth celebrating. A legacy worth preserving.",
  welcomeMessage: [
    "Today, we remember and celebrate the life of Olaosebikan Taiwo.",
    "A father, a family man, and a person whose story continues through the lives he touched. His journey was filled with moments, relationships, experiences, and memories that deserve to be preserved.",
    "This space is dedicated to celebrating his life, remembering the moments we shared, and bringing together the voices of everyone who knew and loved him.",
    "Though we can no longer create new memories together, the ones we carry will remain a part of us.",
  ].join("\n\n"),
  storyHeading: "Every life tells a story. This is his.",
  storyPreview:
    "From his beginnings to the family he built and the people he touched along the way, his story is being gathered here, chapter by chapter, by those who knew him best.",
  legacyHeading: "More than the years he lived, we celebrate the lives he touched.",
  legacyIntro:
    "The values he held, the lessons he passed on, and the way he made people feel continue in everyone who knew him.",
  tributeCtaHeading: "Your memories are part of his story.",
  tributeCtaMessage:
    "Did you share a moment with him? Have a story, memory, or a few words you'd like to share? We would love to hear from you.",
  biography: null,
  heroImage: "/photos/portrait-cream-agbada.jpg",
  heroImageAlt: "Olaosebikan Taiwo smiling in a cream agbada with brown embroidery and a dark cap",
  welcomeImage: "/photos/portrait-green-attire.jpg",
  welcomeImageAlt: "Olaosebikan Taiwo smiling in a green patterned outfit and a green cap",
  updatedAt: null,
};

/** The first family photographs (files in /public/photos). Mirrors the migration. */
export const defaultGallery: GalleryImage[] = [
  {
    file: "outdoors-together.jpg",
    alt: "Olaosebikan Taiwo standing outdoors under a cloudy sky beside a young man in a suit, hard hat and green sash",
    width: 1350,
    height: 1800,
    featured: true,
  },
  {
    file: "portrait-cream-agbada.jpg",
    alt: "Olaosebikan Taiwo smiling in a cream agbada with brown embroidery and a dark cap, against a blue backdrop",
    width: 715,
    height: 910,
    featured: false,
  },
  {
    file: "portrait-green-attire.jpg",
    alt: "Olaosebikan Taiwo smiling in a green patterned outfit and a green cap",
    width: 1350,
    height: 1800,
    featured: false,
  },
  {
    file: "portrait-navy-suit.jpg",
    alt: "Olaosebikan Taiwo in a navy shirt, trousers and hat, standing in front of a house with ornate iron gates",
    width: 960,
    height: 1280,
    featured: false,
  },
].map((p, i) => ({
  id: `default-photo-${i}`,
  imageUrl: `/photos/${p.file}`,
  storagePath: null,
  caption: null,
  altText: p.alt,
  category: "other-memories",
  imageDate: null,
  width: p.width,
  height: p.height,
  displayOrder: i,
  isFeatured: p.featured,
  contributedBy: null,
}));

export const defaultBiography: BiographySection[] = [
  {
    slug: "childhood",
    title: "Childhood and upbringing",
    body: "Where he was born and raised, his parents and siblings, and the home and community that shaped his earliest years.",
  },
  {
    slug: "education",
    title: "Education",
    body: "The schools he attended, the teachers and classmates who mattered to him, and what he studied.",
  },
  {
    slug: "early-adulthood",
    title: "Early adulthood",
    body: "The years in which he found his way: where he lived, the choices he made, and the people who walked with him.",
  },
  {
    slug: "career",
    title: "Career and professional journey",
    body: "The work he did, the places he worked, and the colleagues who knew him.",
  },
  {
    slug: "family",
    title: "Marriage and family",
    body: "The family he built and the home he made.",
  },
  {
    slug: "friendships",
    title: "Friendships and community",
    body: "His friends, his neighbours, his place of worship, and the community he belonged to.",
  },
  {
    slug: "values",
    title: "Values and personal principles",
    body: "What he believed in and how he lived those beliefs each day.",
  },
  {
    slug: "legacy",
    title: "Life lessons and legacy",
    body: "The lessons he passed on and the legacy that continues through those who loved him.",
  },
].map((s, i) => ({
  id: `default-bio-${s.slug}`,
  ...s,
  imageUrl: null,
  imageAlt: null,
  displayOrder: i,
  isPlaceholder: true,
}));

export const defaultLegacy: LegacyItem[] = [
  { title: "A value he lived by", description: "A principle he held close." },
  { title: "A lesson he taught", description: "Something he passed on to those around him." },
  { title: "Something he often said", description: "Words the family still hears in his voice." },
  { title: "How he made people feel", description: "What people remember most about being with him." },
].map((l, i) => ({
  id: `default-legacy-${i}`,
  ...l,
  displayOrder: i,
  isPlaceholder: true,
}));

export const defaultTimeline: TimelineMilestone[] = [
  {
    year: "29 October 1962",
    title: "Born",
    description: "Olaosebikan Taiwo is born.",
    category: "Early Life",
    isPlaceholder: false,
  },
  {
    year: "Year to be added",
    title: "Education",
    description: "A milestone from his school years.",
    category: "Youth and Education",
    isPlaceholder: true,
  },
  {
    year: "Year to be added",
    title: "Career",
    description: "A milestone from his working life.",
    category: "Career",
    isPlaceholder: true,
  },
  {
    year: "Year to be added",
    title: "Family",
    description: "A milestone in the family he built.",
    category: "Family",
    isPlaceholder: true,
  },
  {
    year: "29 November 2026",
    title: "Passed on",
    description: "He passed away, deeply loved and forever remembered.",
    category: "Later Years",
    isPlaceholder: false,
  },
].map((m, i) => ({
  id: `default-timeline-${i}`,
  ...m,
  imageUrl: null,
  displayOrder: i,
}));
