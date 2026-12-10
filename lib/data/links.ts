import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { RESOURCE_TYPES } from "@/lib/constants";
import { isUuid } from "@/lib/validation/url";
import type { AdminFormData, CardLink, Category, Tag } from "@/types/database";

export interface CatalogQuery {
  q: string;
  category: string;
  tags: string[];
  type: string;
  vis: "" | "public" | "private";
  sort: "newest" | "az";
}

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export function parseCatalogQuery(sp: SP): CatalogQuery {
  const rawTags = sp.tag === undefined ? [] : Array.isArray(sp.tag) ? sp.tag : [sp.tag];
  const vis = one(sp.vis);
  const type = one(sp.type);
  const category = one(sp.category);
  return {
    q: one(sp.q).slice(0, 100),
    category: isUuid(category) ? category : "",
    tags: [...new Set(rawTags.filter(isUuid))].slice(0, 10),
    type: (RESOURCE_TYPES as readonly string[]).includes(type) ? type : "",
    vis: vis === "public" || vis === "private" ? vis : "",
    sort: one(sp.sort) === "az" ? "az" : "newest",
  };
}

export const hasActiveFilters = (q: CatalogQuery) =>
  !!(q.q || q.category || q.tags.length || q.type || q.vis);

const SELECT =
  "*, category:categories(id,name,icon), link_tags(tag:tags(id,name,slug,background_color,text_color))";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function normalize(row: any): CardLink {
  const { link_tags, ...rest } = row;
  const tags: Tag[] = (link_tags ?? [])
    .map((x: { tag: Tag | null }) => x.tag)
    .filter(Boolean)
    .sort((a: Tag, b: Tag) => a.name.localeCompare(b.name));
  return { ...rest, tags } as CardLink;
}

/**
 * Semua query memakai client milik user, jadi RLS yang menentukan resource mana yang terlihat.
 * `onlyIds` membatasi hasil (mis. halaman Saved).
 */
export async function fetchLinks(
  supabase: SupabaseClient,
  query: Partial<CatalogQuery> = {},
  opts: { onlyIds?: string[] | null; limit?: number } = {},
): Promise<CardLink[]> {
  let ids: string[] | null = opts.onlyIds ?? null;

  if (query.tags?.length) {
    const { data } = await supabase.from("link_tags").select("link_id, tag_id").in("tag_id", query.tags);
    const count = new Map<string, number>();
    for (const r of data ?? []) count.set(r.link_id, (count.get(r.link_id) ?? 0) + 1);
    const matching = [...count].filter(([, n]) => n === query.tags!.length).map(([id]) => id);
    ids = ids ? ids.filter((i) => matching.includes(i)) : matching;
  }
  if (ids && ids.length === 0) return [];

  let qb = supabase.from("links").select(SELECT);
  if (ids) qb = qb.in("id", ids);
  if (query.category) qb = qb.eq("category_id", query.category);
  if (query.type) qb = qb.eq("resource_type", query.type);
  if (query.vis) qb = qb.eq("visibility", query.vis);
  if (query.q) {
    const s = query.q.replace(/[%_,()*\\"']/g, " ").trim();
    if (s) qb = qb.or(`title.ilike.%${s}%,description.ilike.%${s}%`);
  }
  qb = query.sort === "az"
    ? qb.order("title", { ascending: true })
    : qb.order("created_at", { ascending: false });

  const { data, error } = await qb.limit(opts.limit ?? 500);
  if (error) throw new Error(error.message);
  return (data ?? []).map(normalize);
}

export async function fetchLinkById(supabase: SupabaseClient, id: string): Promise<CardLink | null> {
  const { data } = await supabase.from("links").select(SELECT).eq("id", id).maybeSingle();
  return data ? normalize(data) : null;
}

export async function fetchSavedIds(supabase: SupabaseClient, userId: string): Promise<string[]> {
  const { data } = await supabase.from("bookmarks").select("link_id").eq("user_id", userId);
  return (data ?? []).map((r) => r.link_id);
}

export async function fetchCategories(supabase: SupabaseClient): Promise<Category[]> {
  const { data } = await supabase.from("categories").select("*").order("name");
  return (data ?? []) as Category[];
}

export async function fetchTags(supabase: SupabaseClient): Promise<Tag[]> {
  const { data } = await supabase.from("tags").select("*").order("name");
  return (data ?? []) as Tag[];
}

/** Data tambahan untuk form admin (hanya dipanggil setelah role admin terverifikasi). */
export async function fetchAdminFormData(supabase: SupabaseClient): Promise<AdminFormData> {
  const [categories, tags, users, perms] = await Promise.all([
    fetchCategories(supabase),
    fetchTags(supabase),
    supabase.from("profiles").select("id, username, is_active").eq("role", "user").order("username"),
    supabase.from("link_permissions").select("link_id, user_id"),
  ]);
  const permMap: Record<string, string[]> = {};
  for (const p of perms.data ?? []) (permMap[p.link_id] ??= []).push(p.user_id);
  return { categories, tags, users: users.data ?? [], permMap };
}
