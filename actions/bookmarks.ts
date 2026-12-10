"use server";

import { revalidatePath } from "next/cache";
import { assertUser } from "@/lib/auth/guards";
import { createClient } from "@/lib/supabase/server";
import { isUuid } from "@/lib/validation/url";
import type { ActionResult } from "@/types/database";

/** RLS memastikan hanya resource yang boleh dilihat user yang bisa disimpan. */
export async function toggleBookmarkAction(linkId: string, save: boolean): Promise<ActionResult> {
  try {
    const me = await assertUser();
    if (!isUuid(linkId)) return { ok: false, error: "Resource tidak valid." };
    const supabase = await createClient();
    if (save) {
      const { error } = await supabase
        .from("bookmarks")
        .upsert({ user_id: me.id, link_id: linkId }, { onConflict: "user_id,link_id", ignoreDuplicates: true });
      if (error) return { ok: false, error: "Tidak dapat menyimpan resource ini." };
    } else {
      const { error } = await supabase.from("bookmarks").delete().eq("user_id", me.id).eq("link_id", linkId);
      if (error) return { ok: false, error: "Gagal menghapus dari simpanan." };
    }
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Terjadi kesalahan." };
  }
}
