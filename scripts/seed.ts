/**
 * Seed akun awal (idempoten). Jalankan: npm run seed
 * Butuh .env.local berisi NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY.
 * Akun yang sudah ada TIDAK ditimpa (password & data dibiarkan).
 */
import { config } from "dotenv";
import { createClient } from "@supabase/supabase-js";
import { toAuthEmail } from "../lib/auth/identity";

config({ path: ".env.local" });

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !anonKey || !serviceKey) {
  console.error("✖ Isi NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, dan SUPABASE_SERVICE_ROLE_KEY di .env.local");
  process.exit(1);
}

const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });

const ACCOUNTS = [
  { username: "admin@zorcaa.neo", password: "admin123", role: "admin" as const },
  { username: "user", password: "12345678", role: "user" as const },
];

const primary = process.env.INTERNAL_EMAIL_DOMAIN ?? "zcneo.local";
const fallback = process.env.INTERNAL_EMAIL_FALLBACK_DOMAIN ?? "zcneo.app";

async function ensureAccount(a: (typeof ACCOUNTS)[number]) {
  const { data: existing, error: lookupErr } = await admin
    .from("profiles").select("id, email, role").ilike("username", a.username).maybeSingle();
  if (lookupErr) throw new Error(`Gagal membaca profiles (sudah menjalankan 0001_schema.sql?): ${lookupErr.message}`);
  if (existing) {
    console.log(`• ${a.username}: sudah ada (${existing.role}), dilewati`);
    return { email: existing.email as string, created: false };
  }

  const candidates = [...new Set([toAuthEmail(a.username, primary), toAuthEmail(a.username, fallback)])];
  let lastError = "";
  for (const email of candidates) {
    const { error } = await admin.auth.admin.createUser({
      email,
      password: a.password,
      email_confirm: true,
      // app_metadata hanya bisa diisi service role → aman untuk menentukan role.
      app_metadata: { username: a.username, role: a.role, must_change_password: true },
    });
    if (!error) {
      console.log(`✔ ${a.username}: dibuat (${a.role}) → ${email}`);
      return { email, created: true };
    }
    lastError = error.message;
    const emailRejected = /email/i.test(error.message) && /(invalid|not allowed|domain)/i.test(error.message);
    if (!emailRejected) break;
    console.warn(`  email ${email} ditolak (${error.message}), mencoba domain berikutnya…`);
  }
  throw new Error(`Gagal membuat ${a.username}: ${lastError}`);
}

async function verifyLogin(a: (typeof ACCOUNTS)[number], email: string) {
  const client = createClient(url!, anonKey!, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await client.auth.signInWithPassword({ email, password: a.password });
  if (error || !data.user) throw new Error(`Login ${a.username} gagal: ${error?.message}`);
  const { data: profile, error: pErr } = await client.from("profiles").select("username, role, is_active").eq("id", data.user.id).single();
  if (pErr) throw new Error(`Profil ${a.username} tidak terbaca lewat RLS: ${pErr.message}`);
  if (profile.role !== a.role || !profile.is_active) throw new Error(`Profil ${a.username} tidak sesuai: ${JSON.stringify(profile)}`);
  await client.auth.signOut();
  console.log(`✔ login ${a.username} berhasil, role=${profile.role}`);
}

async function main() {
  for (const a of ACCOUNTS) {
    const { email, created } = await ensureAccount(a);
    // Akun lama tidak diverifikasi: passwordnya mungkin sudah diganti.
    if (created) await verifyLogin(a, email);
  }
  console.log("\nSelesai. Password awal bersifat sementara: akun ditandai wajib ganti password.");
}

main().catch((e) => {
  console.error("✖", e.message ?? e);
  process.exit(1);
});
