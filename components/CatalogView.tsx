import { createClient } from "@/lib/supabase/server";
import {
  fetchAdminFormData, fetchCategories, fetchLinks, fetchSavedIds, fetchTags, parseCatalogQuery, hasActiveFilters,
} from "@/lib/data/links";
import { AdminLinkProvider, AddLinkButton } from "@/components/AdminLinkProvider";
import { CatalogFilters } from "@/components/CatalogFilters";
import { ResourceGrid } from "@/components/ResourceGrid";
import type { Profile } from "@/types/database";

type SP = Record<string, string | string[] | undefined>;

/**
 * Katalog kartu yang SAMA untuk admin dan user. Perbedaan hanya: admin dibungkus AdminLinkProvider
 * (menu Edit/Duplicate/Delete + tombol Add Link). Data tetap difilter RLS di database.
 */
export async function CatalogView({
  profile, searchParams, scope = "all", emptyText, showAdd = false,
}: { profile: Profile; searchParams: SP; scope?: "all" | "saved"; emptyText?: string; showAdd?: boolean }) {
  const supabase = await createClient();
  const query = parseCatalogQuery(searchParams);
  const savedIds = await fetchSavedIds(supabase, profile.id);
  const [links, categories, tags] = await Promise.all([
    fetchLinks(supabase, query, { onlyIds: scope === "saved" ? savedIds : null }),
    fetchCategories(supabase),
    fetchTags(supabase),
  ]);
  const filtered = hasActiveFilters(query);

  const body = (
    <>
      {showAdd && profile.role === "admin" && <div className="mb-4 flex justify-end"><AddLinkButton /></div>}
      <CatalogFilters categories={categories} tags={tags} />
      <p className="mb-3 text-sm text-vault-muted" aria-live="polite">{links.length} resource</p>
      <ResourceGrid
        links={links}
        savedIds={new Set(savedIds)}
        emptyText={emptyText ?? (filtered ? "Tidak ada resource yang cocok dengan filter." : "Belum ada resource.")}
      />
    </>
  );

  if (profile.role !== "admin") return body;
  const data = await fetchAdminFormData(supabase);
  return <AdminLinkProvider data={data}>{body}</AdminLinkProvider>;
}
