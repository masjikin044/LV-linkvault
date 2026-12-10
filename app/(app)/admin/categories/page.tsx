import { requireAdmin } from "@/lib/auth/guards";
import { createClient } from "@/lib/supabase/server";
import { fetchCategories } from "@/lib/data/links";
import { CategoryManager } from "@/components/CategoryManager";
import { PageHeader } from "@/components/PageHeader";

export const metadata = { title: "Categories" };

export default async function CategoriesPage() {
  await requireAdmin();
  const supabase = await createClient();
  const [categories, { data: links }] = await Promise.all([fetchCategories(supabase), supabase.from("links").select("category_id")]);
  const counts: Record<string, number> = {};
  for (const l of links ?? []) if (l.category_id) counts[l.category_id] = (counts[l.category_id] ?? 0) + 1;
  return (
    <div>
      <PageHeader title="Categories" description="Kelompokkan resource berdasarkan kategori." />
      <CategoryManager categories={categories} counts={counts} />
    </div>
  );
}
