import Link from "next/link";
import { PhotoReviewCard, type PhotoSubmissionView } from "@/components/admin/PhotoReviewCard";
import { AdminPageHeader } from "@/components/admin/ui";
import { ShareButtons } from "@/components/site/ShareButtons";
import { requireAdminPage } from "@/lib/auth";
import { TRIBUTE_BUCKET } from "@/lib/constants";

const FILTERS = [
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Declined" },
  { value: "all", label: "All" },
] as const;

export default async function AdminPhotosPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { db } = await requireAdminPage();
  const sp = await searchParams;
  const status = FILTERS.some((f) => f.value === sp.status) ? sp.status! : "pending";

  let query = db
    .from("photo_submissions")
    .select("*, gallery_images(image_url)")
    .order("created_at", { ascending: status === "pending" })
    .limit(200);
  if (status !== "all") query = query.eq("status", status);
  const [{ data, error }, { data: profile }] = await Promise.all([
    query,
    db.from("memorial_profile").select("full_name").eq("id", 1).maybeSingle(),
  ]);
  const rows = data ?? [];

  // Private files are previewed through short-lived signed URLs.
  const privatePaths = rows.filter((r) => r.status !== "approved").map((r) => r.image_path as string);
  const signed = new Map<string, string>();
  if (privatePaths.length) {
    const { data: urls } = await db.storage.from(TRIBUTE_BUCKET).createSignedUrls(privatePaths, 3600);
    urls?.forEach((u) => u.path && u.signedUrl && signed.set(u.path, u.signedUrl));
  }

  const photos: PhotoSubmissionView[] = rows.map((r) => ({
    id: r.id,
    contributorName: r.contributor_name,
    relationship: r.relationship,
    email: r.email_private,
    title: r.title,
    imageDate: r.image_date,
    status: r.status,
    createdAt: r.created_at,
    imageUrl:
      r.status === "approved"
        ? ((r.gallery_images as { image_url: string } | null)?.image_url ?? null)
        : (signed.get(r.image_path) ?? null),
  }));

  return (
    <>
      <AdminPageHeader
        title="Shared photographs"
        description="Photographs sent in by family and friends from the Share Photographs page. Approving one adds it to the gallery with its title; nothing appears until you approve it."
      />
      <nav aria-label="Filter by status" className="-mx-1 mb-6 flex gap-1 overflow-x-auto px-1">
        {FILTERS.map((f) => (
          <Link
            key={f.value}
            href={`/admin/photos?status=${f.value}`}
            aria-current={status === f.value ? "page" : undefined}
            className={`inline-flex min-h-10 shrink-0 items-center rounded-full px-4 text-sm ${
              status === f.value ? "bg-charcoal text-ivory" : "text-earth hover:bg-sand/70"
            }`}
          >
            {f.label}
          </Link>
        ))}
      </nav>
      {error && <p role="alert" className="mb-4 text-sm text-[#8a3f2f]">Photographs could not be loaded. Please refresh.</p>}
      {photos.length ? (
        <ul className="space-y-5">
          {photos.map((p) => <PhotoReviewCard key={p.id} photo={p} />)}
        </ul>
      ) : (
        <div className="rounded-xl border border-dashed border-sand-deep p-10 text-center text-sm text-mist">
          {status === "pending" ? "No photographs are waiting for review." : "Nothing here yet."}
          <div className="mx-auto mt-6 max-w-md">
            <p className="mb-4 text-earth">Invite people to share their photographs:</p>
            <ShareButtons name={profile?.full_name ?? "Olaosebikan Taiwo"} path="/share-photos" variant="photos" className="justify-center" />
          </div>
        </div>
      )}
    </>
  );
}
