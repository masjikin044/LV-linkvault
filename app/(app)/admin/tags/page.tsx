import { requireAdmin } from "@/lib/auth/guards";
import { createClient } from "@/lib/supabase/server";
import { fetchTags } from "@/lib/data/links";
import { PageHeader } from "@/components/PageHeader";
import { TagManager } from "@/components/TagManager";

export const metadata = { title: "Tags" };

export default async function TagsPage() {
  await requireAdmin();
  const supabase = await createClient();
  const [tags, { data: lt }] = await Promise.all([fetchTags(supabase), supabase.from("link_tags").select("tag_id")]);
  const usage: Record<string, number> = {};
  for (const r of lt ?? []) usage[r.tag_id] = (usage[r.tag_id] ?? 0) + 1;
  return (
    <div>
      <PageHeader title="Tags Management" description="Nama dan warna tag berlaku otomatis di semua kartu yang memakainya." />
      <TagManager tags={tags} usage={usage} />
    </div>
  );
}
