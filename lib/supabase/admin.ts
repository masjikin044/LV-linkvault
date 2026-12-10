import "server-only";
import { createClient } from "@supabase/supabase-js";

/**
 * Client service-role: MELEWATI RLS. Hanya boleh dipakai di server
 * setelah role admin diverifikasi (lihat lib/auth/guards.ts, Tahap 4).
 */
export function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  );
}
