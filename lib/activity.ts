import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

const SENSITIVE = /pass|secret|token|key|credential/i;

function clean(meta: Record<string, unknown> = {}) {
  return Object.fromEntries(Object.entries(meta).filter(([k]) => !SENSITIVE.test(k)));
}

/** Mencatat aktivitas via service role. Tidak pernah melempar error & tidak menyimpan secret. */
export async function logActivity(p: {
  actorId: string | null;
  action: string;
  entityType?: string;
  entityId?: string | null;
  metadata?: Record<string, unknown>;
}) {
  try {
    await createAdminClient().from("activity_logs").insert({
      actor_id: p.actorId,
      action: p.action,
      entity_type: p.entityType ?? null,
      entity_id: p.entityId ?? null,
      metadata: clean(p.metadata),
    });
  } catch (e) {
    console.error("[activity]", e);
  }
}
