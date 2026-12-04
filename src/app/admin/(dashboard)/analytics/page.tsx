import Link from "next/link";
import { AnalyticsDashboard, type Summary } from "@/components/admin/AnalyticsDashboard";
import { AdminPageHeader } from "@/components/admin/ui";
import { requireAdminPage } from "@/lib/auth";

const RANGES = [
  { days: 7, label: "7 days" },
  { days: 30, label: "30 days" },
  { days: 90, label: "90 days" },
  { days: 365, label: "1 year" },
];

export default async function AnalyticsPage({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  const { db } = await requireAdminPage();
  const sp = await searchParams;
  const days = RANGES.some((r) => String(r.days) === sp.days) ? Number(sp.days) : 30;
  const { data, error } = await db.rpc("analytics_summary", { p_days: days });
  const s = data as Summary | null;

  return (
    <>
      <AdminPageHeader
        title="Analytics"
        description="Visits and activity across the memorial. Anonymous and cookie-free: no names, emails or IP addresses are stored, and visitors who ask browsers not to track them are not counted."
      >
        <nav aria-label="Date range" className="flex gap-1">
          {RANGES.map((r) => (
            <Link
              key={r.days}
              href={`/admin/analytics?days=${r.days}`}
              aria-current={r.days === days ? "page" : undefined}
              className={`inline-flex min-h-10 items-center rounded-full px-4 text-sm ${
                r.days === days ? "bg-charcoal text-ivory" : "text-earth hover:bg-sand/70"
              }`}
            >
              {r.label}
            </Link>
          ))}
        </nav>
      </AdminPageHeader>

      {error || !s ? (
        <div role="alert" className="rounded-xl border border-dashed border-sand-deep p-8 text-sm leading-relaxed text-earth">
          Analytics isn&apos;t switched on yet. Run{" "}
          <code className="rounded bg-sand px-1.5 py-0.5">supabase/migrations/20261204000000_analytics.sql</code> in the
          Supabase SQL Editor, then refresh this page. Visits are counted from that moment on.
        </div>
      ) : (
        <AnalyticsDashboard s={s} />
      )}
    </>
  );
}

