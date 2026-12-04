import { EVENT_LABELS, sourceName, type AnalyticsEvent } from "@/lib/analytics-events";

/** Single-series chart colour, validated for contrast and chroma on the paper surface. */
const BAR = "#a0662a";

type Row = { label: string; views?: number; visitors?: number; count?: number };
export type Summary = {
  days: number;
  totals: Record<string, number>;
  daily: { day: string; views: number; visitors: number }[];
  pages: Row[];
  sources: Row[];
  countries: Row[];
  devices: Row[];
  shares: Row[];
  recent: { created_at: string; event: AnalyticsEvent; path: string | null; country: string | null; device: string | null; source: string | null; detail: string | null }[];
};

const PAGE_NAMES: Record<string, string> = {
  "/": "Home",
  "/his-story": "His Story",
  "/gallery": "Gallery",
  "/tributes": "Tributes",
  "/write-a-tribute": "Write a Tribute",
  "/share-photos": "Share Photographs",
};
const pageName = (p: string) => PAGE_NAMES[p] ?? (p.startsWith("/tributes/") ? "A tribute’s own page" : p);

const countryNames = new Intl.DisplayNames(["en"], { type: "region" });
const countryName = (code: string) => {
  try {
    return code && code !== "??" && code !== "XX" && code !== "T1" ? countryNames.of(code) ?? code : "Unknown";
  } catch {
    return code;
  }
};

const fmt = (n: number) => n.toLocaleString("en-GB");
const dayLabel = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

export function AnalyticsDashboard({ s }: { s: Summary }) {
  const t = s.totals;
  const tiles = [
    { label: "Page views", value: t.views },
    { label: "Visitors", value: t.visitors, note: "unique per day" },
    { label: "Tributes sent", value: t.tribute_submitted, note: t.tribute_started ? `${fmt(t.tribute_started)} started writing` : undefined },
    { label: "Photo submissions", value: t.photos_submitted },
    { label: "Shares", value: t.shares, note: "WhatsApp, share menu, copied link" },
    { label: "Tributes opened", value: t.tribute_opened },
    { label: "Photos opened", value: t.photo_opened },
  ];

  return (
    <div className="space-y-8">
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
        {tiles.map((x) => (
          <li key={x.label} className="rounded-xl border border-sand-deep bg-paper p-4">
            <span className="block font-serif text-4xl text-charcoal tabular-nums">{fmt(x.value ?? 0)}</span>
            <span className="mt-1 block text-xs text-earth">{x.label}</span>
            {x.note && <span className="mt-0.5 block text-[0.7rem] text-mist">{x.note}</span>}
          </li>
        ))}
      </ul>

      <DailyChart daily={s.daily} />

      <div className="grid gap-6 lg:grid-cols-2">
        <RankedList title="Most visited pages" unit="views" rows={s.pages.map((r) => ({ label: pageName(r.label), value: r.views ?? 0 }))} />
        <RankedList
          title="Where visitors came from"
          unit="visitors"
          hint="Links with ?ref=… (e.g. a QR code) show by name; otherwise the referring website."
          rows={mergeRows(s.sources.map((r) => ({ label: sourceName(r.label), value: r.visitors ?? 0 })))}
        />
        <RankedList title="Countries" unit="visitors" rows={s.countries.map((r) => ({ label: countryName(r.label), value: r.visitors ?? 0 }))} />
        <RankedList
          title="Devices"
          unit="visitors"
          rows={s.devices.map((r) => ({ label: r.label.charAt(0).toUpperCase() + r.label.slice(1), value: r.visitors ?? 0 }))}
        />
      </div>

      <RecentActivity recent={s.recent} />
    </div>
  );
}

function DailyChart({ daily }: { daily: Summary["daily"] }) {
  const max = Math.max(1, ...daily.map((d) => d.views));
  const total = daily.reduce((a, d) => a + d.views, 0);
  const tick = Math.max(1, Math.ceil(daily.length / 6));
  return (
    <section className="rounded-xl border border-sand-deep bg-paper p-5 sm:p-6" aria-labelledby="daily-heading">
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="daily-heading" className="text-2xl">Page views per day</h2>
        <span className="text-sm text-mist tabular-nums">Busiest day: {fmt(max === 1 && total === 0 ? 0 : max)}</span>
      </div>
      {total === 0 ? (
        <p className="mt-6 rounded-lg border border-dashed border-sand-deep p-8 text-center text-sm text-mist">
          No visits recorded in this period yet.
        </p>
      ) : (
        <>
          <div className="relative mt-6 h-48">
            {/* Recessive gridlines at 0, half and max */}
            {[0, 0.5, 1].map((f) => (
              <div key={f} aria-hidden className="absolute inset-x-0 border-t border-sand" style={{ bottom: `${f * 100}%` }}>
                <span className="absolute -top-2.5 right-0 bg-paper pl-1 text-[0.7rem] text-mist tabular-nums">{fmt(Math.round(max * f))}</span>
              </div>
            ))}
            <ol className="absolute inset-0 right-10 flex items-end gap-[2px]" aria-label="Page views per day">
              {daily.map((d) => (
                <li key={d.day} className="group relative flex h-full flex-1 items-end">
                  <span
                    className="block w-full rounded-t-[4px] transition-opacity group-hover:opacity-80"
                    style={{ height: d.views ? `${Math.max(2, (d.views / max) * 100)}%` : 0, background: BAR }}
                  />
                  <span className="sr-only">{`${dayLabel(d.day)}: ${d.views} views, ${d.visitors} visitors`}</span>
                  {/* Hover tooltip; the hit target is the whole column, wider than the bar. */}
                  <span
                    aria-hidden
                    className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 hidden -translate-x-1/2 whitespace-nowrap rounded-md bg-charcoal px-2.5 py-1.5 text-xs text-ivory shadow group-hover:block"
                  >
                    <strong className="font-medium">{dayLabel(d.day)}</strong> · {fmt(d.views)} views · {fmt(d.visitors)} visitors
                  </span>
                </li>
              ))}
            </ol>
          </div>
          <div aria-hidden className="relative mt-2 mr-10 flex text-[0.7rem] text-mist">
            {daily.map((d, i) => (
              <span key={d.day} className="flex-1 overflow-visible text-center whitespace-nowrap">
                {i % tick === 0 ? dayLabel(d.day) : ""}
              </span>
            ))}
          </div>
          <details className="mt-4 text-sm">
            <summary className="cursor-pointer text-gold-deep">Show as a table</summary>
            <table className="mt-3 w-full text-left text-sm">
              <thead>
                <tr className="border-b border-sand-deep text-xs text-mist">
                  <th className="py-1.5 font-medium">Day</th>
                  <th className="py-1.5 text-right font-medium">Views</th>
                  <th className="py-1.5 text-right font-medium">Visitors</th>
                </tr>
              </thead>
              <tbody>
                {[...daily].reverse().map((d) => (
                  <tr key={d.day} className="border-b border-sand">
                    <td className="py-1.5">{dayLabel(d.day)}</td>
                    <td className="py-1.5 text-right tabular-nums">{fmt(d.views)}</td>
                    <td className="py-1.5 text-right tabular-nums">{fmt(d.visitors)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
        </>
      )}
    </section>
  );
}

/** Combines rows that map to the same friendly name (e.g. facebook.com + l.facebook.com). */
function mergeRows(rows: { label: string; value: number }[]) {
  const m = new Map<string, number>();
  rows.forEach((r) => m.set(r.label, (m.get(r.label) ?? 0) + r.value));
  return [...m.entries()].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value);
}

function RankedList({ title, unit, rows, hint }: { title: string; unit: string; rows: { label: string; value: number }[]; hint?: string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <section className="rounded-xl border border-sand-deep bg-paper p-5 sm:p-6">
      <h2 className="text-2xl">{title}</h2>
      {hint && <p className="mt-1 text-xs text-mist">{hint}</p>}
      {rows.length === 0 ? (
        <p className="mt-4 text-sm text-mist">Nothing yet.</p>
      ) : (
        <ol className="mt-4 space-y-3">
          {rows.map((r) => (
            <li key={r.label} title={`${r.label}: ${fmt(r.value)} ${unit}`}>
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className="min-w-0 truncate text-charcoal">{r.label}</span>
                <span className="shrink-0 text-earth tabular-nums">
                  {fmt(r.value)} <span className="text-xs text-mist">{unit}</span>
                </span>
              </div>
              <div className="mt-1.5 h-2 rounded-full bg-sand/70">
                <div className="h-2 rounded-full" style={{ width: `${(r.value / max) * 100}%`, background: BAR }} />
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function RecentActivity({ recent }: { recent: Summary["recent"] }) {
  return (
    <section className="rounded-xl border border-sand-deep bg-paper p-5 sm:p-6" aria-labelledby="recent-heading">
      <h2 id="recent-heading" className="text-2xl">Recent activity</h2>
      <p className="mt-1 text-xs text-mist">The latest shares, submissions and opened tributes and photos (page views are left out).</p>
      {recent.length === 0 ? (
        <p className="mt-4 text-sm text-mist">Nothing yet.</p>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead>
              <tr className="border-b border-sand-deep text-xs text-mist">
                <th className="py-2 pr-3 font-medium">When</th>
                <th className="py-2 pr-3 font-medium">What</th>
                <th className="py-2 pr-3 font-medium">Page</th>
                <th className="py-2 pr-3 font-medium">Where</th>
                <th className="py-2 font-medium">Device</th>
              </tr>
            </thead>
            <tbody>
              {recent.map((r, i) => (
                <tr key={i} className="border-b border-sand align-top">
                  <td className="py-2 pr-3 whitespace-nowrap text-earth">
                    {new Date(r.created_at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Lagos" })}
                  </td>
                  <td className="py-2 pr-3 text-charcoal">
                    {EVENT_LABELS[r.event] ?? r.event}
                    {r.detail && r.event !== "tribute_opened" && <span className="block text-xs text-mist">{r.detail}</span>}
                  </td>
                  <td className="py-2 pr-3 text-earth">{r.path ? pageName(r.path) : "—"}</td>
                  <td className="py-2 pr-3 text-earth">{r.country ? countryName(r.country) : "—"}</td>
                  <td className="py-2 text-earth capitalize">{r.device ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
