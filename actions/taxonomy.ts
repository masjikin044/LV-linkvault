"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { assertAdmin } from "@/lib/auth/guards";
import { createClient } from "@/lib/supabase/server";
import { logActivity } from "@/lib/activity";
import { CATEGORY_ICONS } from "@/lib/icons";
import { isUuid, normalizeHex, slugify } from "@/lib/validation/url";
import type { ActionResult } from "@/types/database";

const fields = (fd: FormData) => Object.fromEntries([...fd.entries()].filter(([, v]) => typeof v === "string"));
const fail = (e: unknown): { ok: false; error: string } => ({ ok: false, error: e instanceof Error ? e.message : "Terjadi kesalahan." });
const dupMessage = (msg: string, what: string) => (/duplicate|unique/i.test(msg) ? `${what} dengan nama tersebut sudah ada.` : msg);

// ---------- Categories ----------
const categorySchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(1, "Nama kategori wajib diisi.").max(60),
  description: z.string().trim().max(300).optional(),
  icon: z.string().refine((v) => v in CATEGORY_ICONS, "Ikon tidak valid."),
});

export async function saveCategoryAction(fd: FormData): Promise<ActionResult> {
  try {
    const me = await assertAdmin();
    const p = categorySchema.safeParse(fields(fd));
    if (!p.success) return { ok: false, error: p.error.issues[0].message };
    const v = p.data;
    const supabase = await createClient();
    const row = { name: v.name, slug: slugify(v.name), description: v.description || null, icon: v.icon };
    const res = v.id && isUuid(v.id)
      ? await supabase.from("categories").update(row).eq("id", v.id)
      : await supabase.from("categories").insert(row);
    if (res.error) return { ok: false, error: dupMessage(res.error.message, "Kategori") };
    await logActivity({ actorId: me.id, action: "category.save", entityType: "category", metadata: { title: v.name } });
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (e) { return fail(e); }
}

export async function deleteCategoryAction(id: string): Promise<ActionResult> {
  try {
    const me = await assertAdmin();
    if (!isUuid(id)) return { ok: false, error: "Kategori tidak valid." };
    const supabase = await createClient();
    const { data: cat } = await supabase.from("categories").select("name").eq("id", id).maybeSingle();
    const { error } = await supabase.from("categories").delete().eq("id", id);
    if (error) return { ok: false, error: error.message };
    await logActivity({ actorId: me.id, action: "category.delete", entityType: "category", entityId: id, metadata: { title: cat?.name } });
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (e) { return fail(e); }
}

// ---------- Tags ----------
const hex = z.string().transform((v, ctx) => {
  const n = normalizeHex(v);
  if (!n) ctx.addIssue({ code: "custom", message: "Warna harus berformat HEX, mis. #1e3a8a." });
  return n ?? "";
});
const tagSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(1, "Nama tag wajib diisi.").max(40, "Nama tag maksimal 40 karakter."),
  background_color: hex,
  text_color: hex,
});

export async function saveTagAction(fd: FormData): Promise<ActionResult> {
  try {
    const me = await assertAdmin();
    const p = tagSchema.safeParse(fields(fd));
    if (!p.success) return { ok: false, error: p.error.issues[0].message };
    const v = p.data;
    const supabase = await createClient();
    const row = { name: v.name, slug: slugify(v.name), background_color: v.background_color, text_color: v.text_color };
    const res = v.id && isUuid(v.id)
      ? await supabase.from("tags").update(row).eq("id", v.id)
      : await supabase.from("tags").insert(row);
    if (res.error) return { ok: false, error: dupMessage(res.error.message, "Tag") };
    await logActivity({ actorId: me.id, action: "tag.save", entityType: "tag", metadata: { title: v.name } });
    revalidatePath("/", "layout"); // nama & warna baru langsung tampil di semua kartu
    return { ok: true };
  } catch (e) { return fail(e); }
}

export async function deleteTagAction(id: string): Promise<ActionResult> {
  try {
    const me = await assertAdmin();
    if (!isUuid(id)) return { ok: false, error: "Tag tidak valid." };
    const supabase = await createClient();
    const { data: tag } = await supabase.from("tags").select("name").eq("id", id).maybeSingle();
    const { error } = await supabase.from("tags").delete().eq("id", id);
    if (error) return { ok: false, error: error.message };
    await logActivity({ actorId: me.id, action: "tag.delete", entityType: "tag", entityId: id, metadata: { title: tag?.name } });
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (e) { return fail(e); }
}
