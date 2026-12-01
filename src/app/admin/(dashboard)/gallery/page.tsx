import { GalleryManager } from "@/components/admin/GalleryManager";
import { AdminPageHeader } from "@/components/admin/ui";
import { requireAdminPage } from "@/lib/auth";
import { toGalleryImage } from "@/lib/mappers";

export default async function AdminGalleryPage() {
  const { db } = await requireAdminPage();
  const [{ data }, { data: profile }] = await Promise.all([
    db.from("gallery_images").select("*").order("display_order").order("created_at"),
    db.from("memorial_profile").select("hero_image").eq("id", 1).maybeSingle(),
  ]);
  return (
    <>
      <AdminPageHeader
        title="Gallery"
        description="Upload, caption, categorise and order photographs. Starred photographs appear first on the homepage; the portrait button sets the hero image."
      />
      <GalleryManager images={(data ?? []).map(toGalleryImage)} heroUrl={profile?.hero_image ?? null} />
    </>
  );
}
