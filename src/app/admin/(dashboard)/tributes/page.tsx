import Link from "next/link";
import { Search } from "lucide-react";
import { StatusBadge, TributeActions } from "@/components/admin/TributeActions";
import { AdminPageHeader } from "@/components/admin/ui";
import { requireAdminPage } from "@/lib/auth";
import { RELATIONSHIPS, relationshipLabel } from "@/lib/constants";
import { toAdminTribute } from "@/lib/mappers";

const PAGE_SIZE = 20;
const FILTERS = [
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "featured", label: "Featured" },
  { value: "rejected", label: "Rejected" },
  { value: "all", label: "All" },
] as const;

type Search = { status?: string; q?: string; relationship?: string; page?: string };

export default async function AdminTributesPage({ searchParams }: { searchParams: Promise<Search> }) {
  const { db } = await requireAdminPage();
  const sp = await searchParams;
  const status = FILTERS.some((f) => f.value === sp.status) ? sp.status! : "pending";
  const relationship = RELATIONSHIPS.some((r) => r.value === sp.relationship) ? sp.relationship : undefined;
  // Strip characters that have meaning inside PostgREST filter strings.
  const q = (sp.q ?? "").replace(/[,()%*\\.:"']/g, " ").trim().slice(0, 80);
  const page = Math.max(1, Number(sp.page) || 1);

  let query = db.from("tributes").select("*", { count: "exact" });
  if (status === "featured") query = query.eq("is_featured", true);
  else if (status !== "all") query = query.eq("status", status);
  if (relationship) query = query.eq("relationship", relationship);
  if (q) query = query.or(`contributor_name.ilike.%${q}%,title.ilike.%${q}%,message.ilike.%${q}%,location.ilike.%${q}%`);
  const { data, count, error } = await query
    .order("created_at", { ascending: status === "pending" })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);

  const tributes = (data ?? []).map((r) => toAdminTribute(r));
  const total = count ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const href = (patch: Partial<Search>) => {
    const p = new URLSearchParams();
    const merged = { status, q: q || undefined, relationship, ...patch };
    Object.entries(merged).forEach(([k, v]) => v && p.set(k, String(v)));
    return `/admin/tributes?${p.toString()}`;
  };

  return (
    <>
      <AdminPageHeader
        title="Tributes"
        description="Read, approve, edit and feature tributes. Nothing is published until you approve it. Contributor emails are visible only here."
      />

      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <nav aria-label="Filter by status" className="-mx-1 flex gap-1 overflow-x-auto px-1">
          {FILTERS.map((f) => (
            <Link
              key={f.value}
              href={href({ status: f.value, page: undefined })}
              aria-current={status === f.value ? "page" : undefined}
              className={`inline-flex min-h-10 shrink-0 items-center rounded-full px-4 text-sm ${
                status === f.value ? "bg-charcoal text-ivory" : "text-earth hover:bg-sand/70"
              }`}
            >
              {f.label}
            </Link>
          ))}
        </nav>
        <form className="flex flex-col gap-2 sm:flex-row" role="search">
          <input type="hidden" name="status" value={status} />
          <label className="sr-only" htmlFor="relationship-filter">Relationship</label>
          <select id="relationship-filter" name="relationship" defaultValue={relationship ?? ""} className="field min-h-11 py-2 text-sm sm:w-40">
            <option value="">All relationships</option>
            {RELATIONSHIPS.map((r) => (
              <option key={r.value} value={r.value}>{r.label}</option>
            ))}
          </select>
          <div className="relative">
            <label className="sr-only" htmlFor="q">Search tributes</label>
            <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-mist" />
            <input id="q" name="q" defaultValue={q} placeholder="Search name or words…" className="field min-h-11 py-2 pl-9 text-sm sm:w-64" />
          </div>
          <button type="submit" className="btn btn-primary min-h-11 py-2">Search</button>
        </form>
      </div>

      {error && <p role="alert" className="mt-6 text-sm text-[#8a3f2f]">Tributes could not be loaded. Please refresh.</p>}

      <p className="mt-6 text-sm text-mist">
        {total} tribute{total === 1 ? "" : "s"}
        {q && <> matching “{q}”</>}
      </p>

      {tributes.length ? (
        <ul className="mt-4 space-y-4">
          {tributes.map((t) => (
            <li key={t.id} className="rounded-xl border border-sand-deep bg-paper p-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <p className="font-medium text-charcoal">
                    {t.contributorName}
                    <span className="font-normal text-mist"> · {relationshipLabel(t.relationship)}{t.location ? ` · ${t.location}` : ""}</span>
                  </p>
                  <p className="mt-0.5 text-xs text-mist">
                    {new Date(t.createdAt).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}
                    {t.email && <> · {t.email}</>}
                    {t.imagePath && <> · has photograph</>}
                  </p>
                </div>
                <StatusBadge status={t.status} featured={t.isFeatured} pinned={t.isPinned} />
              </div>
              <Link href={`/admin/tributes/${t.id}`} className="group mt-3 block">
                {t.title && <p className="font-serif text-xl text-charcoal group-hover:underline">{t.title}</p>}
                <p className="mt-1 line-clamp-3 text-sm leading-relaxed whitespace-pre-line text-earth">{t.message}</p>
                <span className="mt-2 inline-block text-sm text-gold-deep group-hover:underline">Read & edit full tribute</span>
              </Link>
              <div className="mt-4 border-t border-sand pt-4">
                <TributeActions id={t.id} status={t.status} featured={t.isFeatured} pinned={t.isPinned} name={t.contributorName} compact />
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-6 rounded-xl border border-dashed border-sand-deep p-10 text-center text-sm text-mist">
          {status === "pending" && !q ? "No tributes are waiting for review." : "No tributes match these filters."}
        </div>
      )}

      {pages > 1 && (
        <nav aria-label="Pages" className="mt-8 flex items-center justify-center gap-3 text-sm">
          {page > 1 ? <Link className="btn btn-outline min-h-10 py-1.5" href={href({ page: String(page - 1) })}>Previous</Link> : null}
          <span className="text-mist">Page {page} of {pages}</span>
          {page < pages ? <Link className="btn btn-outline min-h-10 py-1.5" href={href({ page: String(page + 1) })}>Next</Link> : null}
        </nav>
      )}
    </>
  );
}
