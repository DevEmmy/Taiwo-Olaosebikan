import Link from "next/link";
import { ArrowRight, CheckCircle2, Circle } from "lucide-react";
import { AdminPageHeader } from "@/components/admin/ui";
import { ShareButtons } from "@/components/site/ShareButtons";
import { QrCodeCard } from "@/components/admin/QrCodeCard";
import { requireAdminPage } from "@/lib/auth";
import { relationshipLabel } from "@/lib/constants";

export default async function AdminOverview() {
  const { db } = await requireAdminPage();
  const count = (q: PromiseLike<{ count: number | null }>) => q.then((r) => r.count ?? 0);
  const t = () => db.from("tributes").select("id", { count: "exact", head: true });

  const [total, pending, approved, rejected, featured, photos, profile, bioPh, timePh, legacyPh, recent, sharedPending] =
    await Promise.all([
      count(t()),
      count(t().eq("status", "pending")),
      count(t().eq("status", "approved")),
      count(t().eq("status", "rejected")),
      count(t().eq("is_featured", true)),
      count(db.from("gallery_images").select("id", { count: "exact", head: true })),
      db.from("memorial_profile").select("full_name, hero_image, welcome_image, biography").eq("id", 1).maybeSingle(),
      count(db.from("biography_sections").select("id", { count: "exact", head: true }).eq("is_placeholder", true)),
      count(db.from("timeline_milestones").select("id", { count: "exact", head: true }).eq("is_placeholder", true)),
      count(db.from("legacy_items").select("id", { count: "exact", head: true }).eq("is_placeholder", true)),
      db
        .from("tributes")
        .select("id, contributor_name, relationship, title, message, created_at")
        .eq("status", "pending")
        .order("created_at", { ascending: false })
        .limit(5),
      count(db.from("photo_submissions").select("id", { count: "exact", head: true }).eq("status", "pending")),
    ]);

  const p = profile.data;
  const stats = [
    { label: "Total tributes", value: total, href: "/admin/tributes?status=all" },
    { label: "Pending review", value: pending, href: "/admin/tributes?status=pending", highlight: pending > 0 },
    { label: "Approved", value: approved, href: "/admin/tributes?status=approved" },
    { label: "Rejected", value: rejected, href: "/admin/tributes?status=rejected" },
    { label: "Featured tributes", value: featured, href: "/admin/tributes?status=featured" },
    { label: "Photographs", value: photos, href: "/admin/gallery" },
    { label: "Shared photos to review", value: sharedPending, href: "/admin/photos", highlight: sharedPending > 0 },
  ];

  const checklist = [
    { done: Boolean(p?.hero_image), label: "Add his portrait for the homepage and social previews", href: "/admin/content#images" },
    { done: Boolean(p?.welcome_image), label: "Add a family photograph beside the welcome message", href: "/admin/content#images" },
    { done: photos > 0, label: "Upload photographs to the gallery", href: "/admin/gallery" },
    { done: bioPh === 0, label: bioPh ? `Write his story — ${bioPh} chapter${bioPh === 1 ? "" : "s"} still placeholder` : "His story chapters written", href: "/admin/story" },
    { done: timePh === 0, label: timePh ? `Complete the timeline — ${timePh} placeholder milestone${timePh === 1 ? "" : "s"}` : "Timeline complete", href: "/admin/timeline" },
    { done: legacyPh === 0, label: legacyPh ? `Describe his legacy — ${legacyPh} placeholder item${legacyPh === 1 ? "" : "s"}` : "Legacy section written", href: "/admin/legacy" },
  ];

  return (
    <>
      <AdminPageHeader title="Overview" description="Everything about the memorial at a glance." />

      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
        {stats.map((s) => (
          <li key={s.label}>
            <Link
              href={s.href}
              className={`block h-full rounded-xl border p-4 transition-colors hover:border-earth ${
                s.highlight ? "border-gold bg-[#f6eedf]" : "border-sand-deep bg-paper"
              }`}
            >
              <span className="block font-serif text-4xl text-charcoal">{s.value}</span>
              <span className="mt-1 block text-xs text-mist">{s.label}</span>
            </Link>
          </li>
        ))}
      </ul>

      <div className="mt-10 grid gap-8 lg:grid-cols-2">
        <section className="rounded-xl border border-sand-deep bg-paper p-6" aria-labelledby="pending-heading">
          <div className="flex items-center justify-between">
            <h2 id="pending-heading" className="text-2xl">Waiting for review</h2>
            <Link href="/admin/tributes?status=pending" className="text-sm text-gold-deep hover:underline">
              View all
            </Link>
          </div>
          {recent.data?.length ? (
            <ul className="mt-4 divide-y divide-sand">
              {recent.data.map((r) => (
                <li key={r.id}>
                  <Link href={`/admin/tributes/${r.id}`} className="group flex items-start gap-3 py-4">
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-charcoal">
                        {r.contributor_name} <span className="font-normal text-mist">· {relationshipLabel(r.relationship)}</span>
                      </p>
                      <p className="mt-1 line-clamp-2 text-sm text-earth">{r.title ? `${r.title} — ` : ""}{r.message}</p>
                    </div>
                    <ArrowRight aria-hidden className="mt-1 size-4 text-mist group-hover:text-charcoal" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-sm text-mist">No tributes are waiting. New submissions will appear here.</p>
          )}
        </section>

        <section className="rounded-xl border border-sand-deep bg-paper p-6" aria-labelledby="checklist-heading">
          <h2 id="checklist-heading" className="text-2xl">Content still to add</h2>
          <p className="mt-1 text-sm text-mist">Placeholders are shown to visitors as “still being gathered”, never as facts.</p>
          <ul className="mt-4 space-y-1">
            {checklist.map((c) => (
              <li key={c.label}>
                <Link href={c.href} className="flex min-h-11 items-center gap-3 rounded-lg px-2 text-sm hover:bg-sand/50">
                  {c.done ? (
                    <CheckCircle2 aria-hidden className="size-5 shrink-0 text-[#3f7a55]" />
                  ) : (
                    <Circle aria-hidden className="size-5 shrink-0 text-gold" />
                  )}
                  <span className={c.done ? "text-mist line-through" : "text-charcoal"}>{c.label}</span>
                  <span className="sr-only">{c.done ? "(done)" : "(to do)"}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="mt-8 rounded-xl border border-sand-deep bg-paper p-6" aria-labelledby="invite-heading">
        <h2 id="invite-heading" className="text-2xl">Invite people to share memories</h2>
        <p className="mt-1 text-sm text-mist">
          Sends a prefilled WhatsApp message with the link to the tribute or photo-sharing page.
        </p>
        <p className="mt-5 text-sm font-medium text-earth">Tributes</p>
        <ShareButtons name={p?.full_name ?? "Olaosebikan Taiwo"} className="mt-2" />
        <p className="mt-6 text-sm font-medium text-earth">Photographs</p>
        <ShareButtons name={p?.full_name ?? "Olaosebikan Taiwo"} path="/share-photos" variant="photos" className="mt-2" />
      </section>

      <QrCodeCard />
    </>
  );
}
