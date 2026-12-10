"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { assertAdmin } from "@/lib/auth/guards";
import { createClient } from "@/lib/supabase/server";
import { logActivity } from "@/lib/activity";
import type { ActionResult } from "@/types/database";

const schema = z.object({
  grant: z.boolean(),
  pairs: z.array(z.object({ link_id: z.string().uuid(), user_id: z.string().uuid() })).min(1).max(1000),
});

/** Grant / revoke akses private secara massal. Dikerjakan lewat client admin → RLS tetap berlaku. */
export async function setPermissionsAction(input: unknown): Promise<ActionResult> {
  try {
    const me = await assertAdmin();
    const p = schema.safeParse(input);
    if (!p.success) return { ok: false, error: "Data izin tidak valid." };
    const { grant, pairs } = p.data;
    const supabase = await createClient();

    if (grant) {
      const { error } = await supabase
        .from("link_permissions")
        .upsert(pairs.map((x) => ({ ...x, granted_by: me.id })), { onConflict: "link_id,user_id", ignoreDuplicates: true });
      if (error) return { ok: false, error: error.message };
    } else {
      const byLink = new Map<string, string[]>();
      for (const x of pairs) byLink.set(x.link_id, [...(byLink.get(x.link_id) ?? []), x.user_id]);
      for (const [link_id, users] of byLink) {
        const { error } = await supabase.from("link_permissions").delete().eq("link_id", link_id).in("user_id", users);
        if (error) return { ok: false, error: error.message };
      }
    }
    await logActivity({
      actorId: me.id,
      action: grant ? "access.grant" : "access.revoke",
      entityType: "link_permission",
      metadata: { count: pairs.length, resources: new Set(pairs.map((x) => x.link_id)).size, users: new Set(pairs.map((x) => x.user_id)).size },
    });
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Terjadi kesalahan." };
  }
}
