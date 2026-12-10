"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { assertAdmin } from "@/lib/auth/guards";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { logActivity } from "@/lib/activity";
import { removeIfUnused, uploadImage, validateImageFile } from "@/lib/storage";
import type { ActionResult } from "@/types/database";

const schema = z.object({
  site_name: z.string().trim().min(1, "Nama website wajib diisi.").max(60),
  description: z.string().trim().max(200).optional(),
  footer: z.string().trim().max(200).optional(),
  theme: z.enum(["dark", "light"]),
});

async function handleImage(supabase: Awaited<ReturnType<typeof createClient>>, fd: FormData, field: string, removeFlag: string, current: string | null): Promise<{ error: string } | { url: string | null }> {
  const file = fd.get(field);
  if (file instanceof File && file.size > 0) {
    const img = await validateImageFile(file);
    if ("error" in img) return { error: img.error };
    const up = await uploadImage(supabase, img, "brand");
    if ("error" in up) return { error: up.error };
    return { url: up.url };
  }
  return { url: fd.get(removeFlag) === "on" ? null : current };
}

export async function saveSettingsAction(fd: FormData): Promise<ActionResult> {
  try {
    const me = await assertAdmin();
    const p = schema.safeParse(Object.fromEntries([...fd.entries()].filter(([, v]) => typeof v === "string")));
    if (!p.success) return { ok: false, error: p.error.issues[0].message };

    const supabase = await createClient();
    const { data: cur } = await createAdminClient().from("website_settings").select("logo_url, favicon_url").maybeSingle();
    const logo = await handleImage(supabase, fd, "logo", "remove_logo", cur?.logo_url ?? null);
    if ("error" in logo) return { ok: false, error: logo.error };
    const fav = await handleImage(supabase, fd, "favicon", "remove_favicon", cur?.favicon_url ?? null);
    if ("error" in fav) return { ok: false, error: fav.error };

    const { error } = await supabase.from("website_settings").update({
      site_name: p.data.site_name,
      description: p.data.description || null,
      footer: p.data.footer || null,
      theme: p.data.theme,
      logo_url: logo.url,
      favicon_url: fav.url,
    }).eq("id", true);
    if (error) return { ok: false, error: error.message };

    if (cur?.logo_url && cur.logo_url !== logo.url) await removeIfUnused(cur.logo_url);
    if (cur?.favicon_url && cur.favicon_url !== fav.url) await removeIfUnused(cur.favicon_url);
    await logActivity({ actorId: me.id, action: "settings.update", entityType: "website_settings", metadata: { title: p.data.site_name, theme: p.data.theme } });
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Terjadi kesalahan." };
  }
}
