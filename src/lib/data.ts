import "server-only";

import { cache } from "react";
import {
  defaultBiography,
  defaultGallery,
  defaultLegacy,
  defaultProfile,
  defaultTimeline,
} from "@/content/defaults";
import { TRIBUTE_BUCKET, TRIBUTES_PAGE_SIZE, isPublicImageRef } from "@/lib/constants";
import {
  PUBLIC_TRIBUTE_COLUMNS,
  toBiography,
  toGalleryImage,
  toLegacy,
  toMilestone,
  toProfile,
  toPublicTribute,
} from "@/lib/mappers";
import { createPublicClient, createServiceClient } from "@/lib/supabase/clients";
import { orderForHomepage } from "@/lib/tribute-order";
import type {
  BiographySection,
  GalleryImage,
  LegacyItem,
  MemorialProfile,
  PublicTribute,
  TimelineMilestone,
} from "@/lib/types";

/** Signed URLs outlive the page cache comfortably. */
const SIGNED_URL_SECONDS = 60 * 60 * 24 * 7;

function logError(scope: string, error: unknown) {
  console.error(`[data:${scope}]`, error);
}

export const getProfile = cache(async (): Promise<MemorialProfile> => {
  const db = createPublicClient();
  if (!db) return defaultProfile;
  const { data, error } = await db.from("memorial_profile").select("*").eq("id", 1).maybeSingle();
  if (error) logError("profile", error);
  return data ? toProfile(data) : defaultProfile;
});

export const getBiography = cache(async (): Promise<BiographySection[]> => {
  const db = createPublicClient();
  if (!db) return defaultBiography;
  const { data, error } = await db.from("biography_sections").select("*").order("display_order");
  if (error) logError("biography", error);
  return data?.length ? data.map(toBiography) : defaultBiography;
});

export const getLegacy = cache(async (): Promise<LegacyItem[]> => {
  const db = createPublicClient();
  if (!db) return defaultLegacy;
  const { data, error } = await db.from("legacy_items").select("*").order("display_order");
  if (error) logError("legacy", error);
  return data ? data.map(toLegacy) : defaultLegacy;
});

export const getTimeline = cache(async (): Promise<TimelineMilestone[]> => {
  const db = createPublicClient();
  if (!db) return defaultTimeline;
  const { data, error } = await db.from("timeline_milestones").select("*").order("display_order");
  if (error) logError("timeline", error);
  return data ? data.map(toMilestone) : defaultTimeline;
});

export const getGallery = cache(async (): Promise<GalleryImage[]> => {
  const db = createPublicClient();
  if (!db) return defaultGallery;
  const { data, error } = await db
    .from("gallery_images")
    .select("*")
    .order("display_order")
    .order("created_at");
  if (error) logError("gallery", error);
  return data ? data.map(toGalleryImage) : [];
});

/** Featured photographs first, topped up with the rest in display order. */
export async function getGalleryPreview(limit = 5): Promise<GalleryImage[]> {
  const all = await getGallery();
  const featured = all.filter((i) => i.isFeatured);
  const rest = all.filter((i) => !i.isFeatured);
  return [...featured, ...rest].slice(0, limit);
}

async function signTributeImages(
  rows: { image_path: string | null }[],
): Promise<Map<string, string>> {
  const urls = new Map<string, string>();
  // Photos attached by the family are already public.
  rows.forEach((r) => r.image_path && isPublicImageRef(r.image_path) && urls.set(r.image_path, r.image_path));
  const paths = rows
    .map((r) => r.image_path)
    .filter((p): p is string => Boolean(p) && !isPublicImageRef(p!));
  if (!paths.length) return urls;
  const service = createServiceClient();
  if (!service) return urls;
  const { data, error } = await service.storage
    .from(TRIBUTE_BUCKET)
    .createSignedUrls(paths, SIGNED_URL_SECONDS);
  if (error) logError("sign", error);
  data?.forEach((d) => {
    if (d.path && d.signedUrl) urls.set(d.path, d.signedUrl);
  });
  return urls;
}

export async function getApprovedTributes(
  page = 1,
  pageSize = TRIBUTES_PAGE_SIZE,
): Promise<{ tributes: PublicTribute[]; total: number; hasMore: boolean }> {
  const db = createPublicClient();
  if (!db) return { tributes: [], total: 0, hasMore: false };
  const from = (page - 1) * pageSize;
  const { data, error, count } = await db
    .from("tributes")
    .select(PUBLIC_TRIBUTE_COLUMNS, { count: "exact" })
    .eq("status", "approved")
    .order("approved_at", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false })
    .range(from, from + pageSize - 1);
  if (error) logError("tributes", error);
  const rows = data ?? [];
  const urls = await signTributeImages(rows);
  const total = count ?? rows.length;
  return {
    tributes: rows.map((r) => toPublicTribute(r, r.image_path ? urls.get(r.image_path) ?? null : null)),
    total,
    hasMore: from + rows.length < total,
  };
}

export const getFeaturedTributes = cache(async (limit = 3): Promise<PublicTribute[]> => {
  const db = createPublicClient();
  if (!db) return [];
  const { data, error } = await db
    .from("tributes")
    .select(PUBLIC_TRIBUTE_COLUMNS)
    .eq("status", "approved")
    .eq("is_featured", true)
    .order("approved_at", { ascending: false })
    .limit(limit);
  if (error) logError("featured", error);
  const rows = data ?? [];
  const urls = await signTributeImages(rows);
  return rows.map((r) => toPublicTribute(r, r.image_path ? urls.get(r.image_path) ?? null : null));
});

export async function getApprovedTribute(id: string): Promise<PublicTribute | null> {
  const db = createPublicClient();
  if (!db || !/^[0-9a-f-]{36}$/i.test(id)) return null;
  const { data } = await db
    .from("tributes")
    .select(PUBLIC_TRIBUTE_COLUMNS)
    .eq("status", "approved")
    .eq("id", id)
    .maybeSingle();
  if (!data) return null;
  const urls = await signTributeImages([data]);
  return toPublicTribute(data, data.image_path ? urls.get(data.image_path) ?? null : null);
}

/**
 * Tributes for the homepage: the pinned tribute, then family (spouse, children,
 * relatives), then everyone else — featured first within each group, newest
 * first. Also returns the total number of approved tributes.
 */
export async function getHomeTributes(limit = 6): Promise<{ tributes: PublicTribute[]; total: number }> {
  const db = createPublicClient();
  if (!db) return { tributes: [], total: 0 };
  const [recent, featured, pinned] = await Promise.all([
    db
      .from("tributes")
      .select(PUBLIC_TRIBUTE_COLUMNS, { count: "exact" })
      .eq("status", "approved")
      .order("approved_at", { ascending: false, nullsFirst: false })
      .limit(80),
    db.from("tributes").select(PUBLIC_TRIBUTE_COLUMNS).eq("status", "approved").eq("is_featured", true).limit(20),
    // is_pinned arrives with a later migration; until it runs this just returns an error we ignore.
    db.from("tributes").select(PUBLIC_TRIBUTE_COLUMNS).eq("status", "approved").eq("is_pinned", true).limit(1),
  ]);
  if (recent.error) logError("home-tributes", recent.error);

  const byId = new Map<string, NonNullable<typeof recent.data>[number]>();
  for (const r of [...(pinned.error ? [] : pinned.data ?? []), ...(featured.data ?? []), ...(recent.data ?? [])]) {
    byId.set(r.id, r);
  }
  const pinnedId = !pinned.error && pinned.data?.[0] ? pinned.data[0].id : null;
  const rows = [...byId.values()];
  const ordered = orderForHomepage(
    rows.map((r) => ({ id: r.id, relationship: r.relationship, isFeatured: r.is_featured, createdAt: r.created_at, row: r })),
    pinnedId,
  )
    .slice(0, limit)
    .map((x) => x.row);

  const urls = await signTributeImages(ordered);
  return {
    tributes: ordered.map((r) => toPublicTribute(r, r.image_path ? urls.get(r.image_path) ?? null : null)),
    total: recent.count ?? rows.length,
  };
}
