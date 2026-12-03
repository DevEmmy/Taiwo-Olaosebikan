import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { TributeEditor } from "@/components/admin/TributeEditor";
import { StatusBadge, TributeActions } from "@/components/admin/TributeActions";
import { requireAdminPage } from "@/lib/auth";
import { TRIBUTE_BUCKET, isPublicImageRef } from "@/lib/constants";
import { toAdminTribute } from "@/lib/mappers";

export default async function AdminTributePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { db } = await requireAdminPage();
  const { data } = await db.from("tributes").select("*").eq("id", id).maybeSingle();
  if (!data) notFound();

  let imageUrl: string | null = null;
  if (data.image_path && isPublicImageRef(data.image_path)) {
    imageUrl = data.image_path;
  } else if (data.image_path) {
    const { data: signed } = await db.storage.from(TRIBUTE_BUCKET).createSignedUrl(data.image_path, 3600);
    imageUrl = signed?.signedUrl ?? null;
  }
  const t = toAdminTribute(data, imageUrl);

  return (
    <>
      <Link href="/admin/tributes" className="inline-flex min-h-11 items-center gap-2 text-sm text-mist hover:text-charcoal">
        <ArrowLeft aria-hidden className="size-4" /> All tributes
      </Link>
      <div className="mt-2 mb-8 flex flex-col gap-4 border-b border-sand pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-4xl">Tribute from {t.contributorName}</h1>
          <p className="mt-2 text-sm text-mist">
            Received {new Date(t.createdAt).toLocaleString("en-GB", { dateStyle: "long", timeStyle: "short" })}
            {t.email ? ` · ${t.email} (private)` : " · no email given"}
          </p>
        </div>
        <StatusBadge status={t.status} featured={t.isFeatured} pinned={t.isPinned} />
      </div>
      <div className="mb-8 rounded-xl border border-sand-deep bg-paper p-5">
        <p className="mb-3 text-sm font-medium text-earth">Moderation</p>
        <TributeActions id={t.id} status={t.status} featured={t.isFeatured} pinned={t.isPinned} name={t.contributorName} afterDelete="/admin/tributes" />
      </div>
      <TributeEditor tribute={t} />
    </>
  );
}
