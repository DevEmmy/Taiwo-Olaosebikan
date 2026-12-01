import { BiographyIntroEditor, StoryEditor } from "@/components/admin/StoryEditor";
import { AdminPageHeader } from "@/components/admin/ui";
import { requireAdminPage } from "@/lib/auth";
import { toBiography } from "@/lib/mappers";

export default async function AdminStoryPage() {
  const { db } = await requireAdminPage();
  const [{ data: sections }, { data: profile }] = await Promise.all([
    db.from("biography_sections").select("*").order("display_order"),
    db.from("memorial_profile").select("biography").eq("id", 1).maybeSingle(),
  ]);
  return (
    <>
      <AdminPageHeader
        title="His Story"
        description="Write each chapter of his life and add photographs. Chapters marked as placeholder are shown to visitors as “still being written”, never as fact."
      />
      <div className="space-y-8">
        <BiographyIntroEditor value={profile?.biography ?? null} />
        <StoryEditor sections={(sections ?? []).map(toBiography)} />
      </div>
    </>
  );
}
