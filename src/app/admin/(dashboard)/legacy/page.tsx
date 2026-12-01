import { LegacyEditor } from "@/components/admin/ListEditors";
import { AdminPageHeader } from "@/components/admin/ui";
import { requireAdminPage } from "@/lib/auth";
import { toLegacy } from "@/lib/mappers";

export default async function AdminLegacyPage() {
  const { db } = await requireAdminPage();
  const { data } = await db.from("legacy_items").select("*").order("display_order");
  return (
    <>
      <AdminPageHeader
        title="His Legacy"
        description="The values, principles, teachings and sayings shown in the “His Legacy” section of the homepage."
      />
      <LegacyEditor items={(data ?? []).map(toLegacy)} />
    </>
  );
}
