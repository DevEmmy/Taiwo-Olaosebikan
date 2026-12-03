/**
 * Homepage order for tributes:
 *   1. the pinned tribute,
 *   2. family before everyone else — spouse, then son/daughter, then relatives,
 *   3. featured before non-featured within each group,
 *   4. newest first.
 */

const FAMILY_RANK: Record<string, number> = {
  spouse: 0,
  son: 1,
  daughter: 1,
  relative: 2,
};

export type OrderableTribute = {
  id: string;
  relationship: string;
  isFeatured: boolean;
  createdAt: string;
};

export function familyRank(relationship: string): number {
  return FAMILY_RANK[relationship] ?? 3;
}

export function orderForHomepage<T extends OrderableTribute>(tributes: T[], pinnedId: string | null): T[] {
  return [...tributes].sort((a, b) => {
    const pin = Number(b.id === pinnedId) - Number(a.id === pinnedId);
    if (pin) return pin;
    const family = Number(familyRank(a.relationship) < 3 ? 0 : 1) - Number(familyRank(b.relationship) < 3 ? 0 : 1);
    if (family) return family;
    const featured = Number(b.isFeatured) - Number(a.isFeatured);
    if (featured) return featured;
    const rank = familyRank(a.relationship) - familyRank(b.relationship);
    if (rank) return rank;
    return b.createdAt.localeCompare(a.createdAt);
  });
}
