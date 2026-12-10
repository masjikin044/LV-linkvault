"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { assertAdmin } from "@/lib/auth/guards";
import { createClient } from "@/lib/supabase/server";
import { logActivity } from "@/lib/activity";
import { RESOURCE_TYPES, DEFAULT_TAG_BG, DEFAULT_TAG_FG } from "@/lib/constants";
import { isSafeIconUrl, isSafeLinkUrl, isUuid, slugify } from "@/lib/validation/url";
import { isOwnStorageUrl, removeIfUnused, uploadImage, validateImageFile } from "@/lib/storage";
import type { ActionResult } from "@/types/database";

const emptyToNull = (v: string | undefined) => (v ? v : null);

const schema = z.object({
  id: z.string().optional(),
  title: z.string().trim().min(1, "Judul wajib diisi.").max(150, "Judul maksimal 150 karakter."),
  url: z.string().trim().max(2048).refine(isSafeLinkUrl, "URL harus diawali http:// atau https://."),
  description: z.string().trim().max(1000, "Deskripsi maksimal 1000 karakter.").optional(),
  category_id: z.string().optional(),
  resource_type: z.enum(RESOURCE_TYPES),
  visibility: z.enum(["public", "private"]),
  favicon_type: z.enum(["auto", "upload", "url"]),
  favicon_url: z.string().trim().optional(),
});

async function resolveTagIds(supabase: Awaited<ReturnType<typeof createClient>>, ids: string[], names: string[]) {
  const bySlug = new Map<string, string>();
  for (const n of names) bySlug.set(slugify(n), n);
  const slugs = [...bySlug.keys()];
  const result = new Set(ids);
  if (slugs.length) {
    const { data: existing } = await supabase.from("tags").select("id, slug").in("slug", slugs);
    const have = new Map<string, string>();
    for (const t of (existing ?? []) as { id: string; slug: string }[]) have.set(t.slug, t.id);
    have.forEach((id) => result.add(id));
    const toInsert = slugs
      .filter((s) => !have.has(s))
      .map((s) => ({ name: bySlug.get(s)!, slug: s, background_color: DEFAULT_TAG_BG, text_color: DEFAULT_TAG_FG }));
    if (toInsert.length) {
      const { data, error } = await supabase.from("tags").insert(toInsert).select("id");
      if (error) throw new Error(`Gagal membuat tag baru: ${error.message}`);
      ((data ?? []) as { id: string }[]).forEach((t) => result.add(t.id));
    }
  }
  return [...result];
}

export async function saveLinkAction(fd: FormData): Promise<ActionResult<{ id: string }>> {
  try {
    const admin = await assertAdmin();
    const supabase = await createClient();

    const parsed = schema.safeParse(Object.fromEntries([...fd.entries()].filter(([, v]) => typeof v === "string")));
    if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
    const v = parsed.data;
    const id = v.id && isUuid(v.id) ? v.id : null;
    const categoryId = v.category_id && isUuid(v.category_id) ? v.category_id : null;

    const tagIds = fd.getAll("tag_ids").map(String).filter(isUuid);
    const newTags = [...new Set(fd.getAll("new_tags").map((x) => String(x).trim()).filter(Boolean))].slice(0, 20);
    if (newTags.some((n) => n.length > 40)) return { ok: false, error: "Nama tag maksimal 40 karakter." };
    const userIds = [...new Set(fd.getAll("permission_user_ids").map(String).filter(isUuid))];

    // Link lama (untuk mempertahankan / membersihkan ikon)
    let old: { favicon_type: string; favicon_url: string | null } | null = null;
    if (id) {
      const { data } = await supabase.from("links").select("favicon_type, favicon_url").eq("id", id).maybeSingle();
      if (!data) return { ok: false, error: "Resource tidak ditemukan." };
      old = data;
    }

    // --- Ikon ---
    let faviconUrl: string | null = null;
    if (v.favicon_type === "url") {
      if (!v.favicon_url || !isSafeIconUrl(v.favicon_url)) {
        return { ok: false, error: "URL ikon harus https dan bukan alamat internal." };
      }
      faviconUrl = v.favicon_url;
    } else if (v.favicon_type === "upload") {
      const file = fd.get("icon_file");
      if (file instanceof File && file.size > 0) {
        const img = await validateImageFile(file);
        if ("error" in img) return { ok: false, error: img.error };
        const up = await uploadImage(supabase, img, "icons");
        if ("error" in up) return { ok: false, error: up.error };
        faviconUrl = up.url;
      } else if (old?.favicon_type === "upload" && old.favicon_url) {
        faviconUrl = old.favicon_url;
      } else if (v.favicon_url && isOwnStorageUrl(v.favicon_url)) {
        faviconUrl = v.favicon_url; // duplikasi: memakai ulang ikon unggahan yang sudah ada
      } else {
        return { ok: false, error: "Pilih file ikon untuk diunggah." };
      }
    }

    const row = {
      title: v.title,
      url: v.url,
      description: emptyToNull(v.description),
      category_id: categoryId,
      resource_type: v.resource_type,
      visibility: v.visibility,
      favicon_type: v.favicon_type,
      favicon_url: faviconUrl,
    };

    let linkId = id;
    if (id) {
      const { error } = await supabase.from("links").update(row).eq("id", id);
      if (error) return { ok: false, error: error.message };
    } else {
      const { data, error } = await supabase.from("links").insert({ ...row, created_by: admin.id }).select("id").single();
      if (error) return { ok: false, error: error.message };
      linkId = data.id;
    }
    if (!linkId) return { ok: false, error: "Gagal menyimpan resource." };

    // --- Tags (many-to-many) ---
    const finalTags = await resolveTagIds(supabase, tagIds, newTags);
    const { data: curTags } = await supabase.from("link_tags").select("tag_id").eq("link_id", linkId);
    const curSet = new Set<string>(((curTags ?? []) as { tag_id: string }[]).map((r) => r.tag_id));
    const removeTags = [...curSet].filter((t) => !finalTags.includes(t));
    const addTags = finalTags.filter((t) => !curSet.has(t));
    if (removeTags.length) await supabase.from("link_tags").delete().eq("link_id", linkId).in("tag_id", removeTags);
    if (addTags.length) {
      const { error } = await supabase.from("link_tags").insert(addTags.map((tag_id) => ({ link_id: linkId, tag_id })));
      if (error) return { ok: false, error: `Resource tersimpan, tetapi tag gagal: ${error.message}` };
    }

    // --- Akses private ---
    if (v.visibility === "private") {
      const { data: cur } = await supabase.from("link_permissions").select("user_id").eq("link_id", linkId);
      const curUsers = new Set<string>(((cur ?? []) as { user_id: string }[]).map((r) => r.user_id));
      const grant = userIds.filter((u) => !curUsers.has(u));
      const revoke = [...curUsers].filter((u) => !userIds.includes(u));
      if (revoke.length) await supabase.from("link_permissions").delete().eq("link_id", linkId).in("user_id", revoke);
      if (grant.length) {
        const { error } = await supabase
          .from("link_permissions")
          .insert(grant.map((user_id) => ({ link_id: linkId, user_id, granted_by: admin.id })));
        if (error) return { ok: false, error: `Resource tersimpan, tetapi izin akses gagal: ${error.message}` };
      }
      if (grant.length) await logActivity({ actorId: admin.id, action: "access.grant", entityType: "link", entityId: linkId, metadata: { title: v.title, users: grant.length } });
      if (revoke.length) await logActivity({ actorId: admin.id, action: "access.revoke", entityType: "link", entityId: linkId, metadata: { title: v.title, users: revoke.length } });
    }

    // Ikon lama yang tak terpakai dibersihkan setelah semuanya tersimpan.
    if (old?.favicon_url && old.favicon_url !== faviconUrl) await removeIfUnused(old.favicon_url);

    await logActivity({ actorId: admin.id, action: id ? "link.update" : "link.create", entityType: "link", entityId: linkId, metadata: { title: v.title, visibility: v.visibility } });
    revalidatePath("/", "layout");
    return { ok: true, id: linkId };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Terjadi kesalahan." };
  }
}

export async function deleteLinkAction(id: string): Promise<ActionResult> {
  try {
    const admin = await assertAdmin();
    if (!isUuid(id)) return { ok: false, error: "Resource tidak valid." };
    const supabase = await createClient();
    const { data: link } = await supabase.from("links").select("title, favicon_url").eq("id", id).maybeSingle();
    if (!link) return { ok: false, error: "Resource tidak ditemukan." };
    const { error } = await supabase.from("links").delete().eq("id", id);
    if (error) return { ok: false, error: error.message };
    await removeIfUnused(link.favicon_url);
    await logActivity({ actorId: admin.id, action: "link.delete", entityType: "link", entityId: id, metadata: { title: link.title } });
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Terjadi kesalahan." };
  }
}
