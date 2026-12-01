import { TimelineEditor } from "@/components/admin/ListEditors";
import { AdminPageHeader } from "@/components/admin/ui";
import { requireAdminPage } from "@/lib/auth";
import { toMilestone } from "@/lib/mappers";

export default async function AdminTimelinePage() {
  const { db } = await requireAdminPage();
  const { data } = await db.from("timeline_milestones").select("*").order("display_order");
  return (
    <>
      <AdminPageHeader
        title="Timeline"
        description="Milestones appear in this order on the His Story page. Placeholders are clearly marked to visitors as details still to be added."
      />
      <TimelineEditor milestones={(data ?? []).map(toMilestone)} />
    </>
  );
}
