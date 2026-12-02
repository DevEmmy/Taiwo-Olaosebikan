import { AdminNav } from "@/components/admin/AdminNav";
import { SetupNotice } from "@/components/admin/SetupNotice";
import { requireAdminPage } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  if (!isSupabaseConfigured()) {
    return (
      <main className="min-h-dvh px-5 py-16">
        <SetupNotice />
      </main>
    );
  }
  const { db, email } = await requireAdminPage();
  const [{ count: pending }, { count: pendingPhotos }] = await Promise.all([
    db.from("tributes").select("id", { count: "exact", head: true }).eq("status", "pending"),
    db.from("photo_submissions").select("id", { count: "exact", head: true }).eq("status", "pending"),
  ]);

  return (
    <div className="min-h-dvh bg-ivory lg:grid lg:grid-cols-[16rem_1fr]">
      <AdminNav email={email} pending={pending ?? 0} pendingPhotos={pendingPhotos ?? 0} />
      <main id="main" className="min-w-0 px-5 py-8 sm:px-8 lg:px-12 lg:py-12">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  );
}
