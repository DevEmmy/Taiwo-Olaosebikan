import { ProfileEditor, ProfileImages } from "@/components/admin/ProfileEditor";
import { AdminPageHeader } from "@/components/admin/ui";
import { requireAdminPage } from "@/lib/auth";
import { toProfile } from "@/lib/mappers";

export default async function AdminContentPage() {
  const { db } = await requireAdminPage();
  const { data } = await db.from("memorial_profile").select("*").eq("id", 1).maybeSingle();
  if (!data) {
    return (
      <>
        <AdminPageHeader title="Memorial content" />
        <p role="alert" className="rounded-xl border border-dashed border-sand-deep p-8 text-sm text-earth">
          The memorial profile row is missing. Run <code>supabase/seed.sql</code> in the Supabase SQL editor, then refresh.
        </p>
      </>
    );
  }
  const profile = toProfile(data);
  return (
    <>
      <AdminPageHeader
        title="Memorial content"
        description="Edit his name, dates and every message on the homepage. Changes appear on the website within moments of saving."
      />
      <section id="images" aria-labelledby="images-heading" className="mb-10 scroll-mt-24">
        <h2 id="images-heading" className="mb-4 text-2xl">Portraits</h2>
        <ProfileImages profile={profile} />
      </section>
      <ProfileEditor profile={profile} />
    </>
  );
}
