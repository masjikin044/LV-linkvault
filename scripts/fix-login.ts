/**
 * Perbaiki login akun awal TANPA mengubah schema / data lain. Jalankan: npm run fix:login
 * Butuh .env.local (NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY).
 *
 * Kenapa seed biasa tidak cukup: `npm run seed` MELEWATI akun yang sudah ada (password tidak disentuh),
 * dan mencari akun hanya lewat username. Jika akun lama bernama `admin` atau passwordnya berbeda,
 * login `admin@zorcaa.neo` tetap gagal. Skrip ini:
 *   1. mencari akun lewat username ATAU email (tidak membuat duplikat),
 *   2. mengatur ulang password ke nilai di bawah, mengonfirmasi email, membuka blokir, mengaktifkan akun,
 *   3. membuat akun jika belum ada (mencoba beberapa email internal bila Supabase menolak domainnya),
 *   4. membuktikan login benar-benar berhasil (sama seperti halaman login).
 * Hanya dua akun ini yang disentuh. Tabel lain tidak diubah.
 */
import { config } from "dotenv";
import { createClient } from "@supabase/supabase-js";
import { isEmail, toAuthEmail } from "../lib/auth/identity";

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

type ProfileRow = { id: string; username: string; email: string | null; role: string; is_active: boolean };

const escapeLike = (v: string) => v.replace(/[\\%_]/g, (m) => `\\${m}`);

/** Email auth yang dicoba saat membuat akun baru. Username tetap seperti yang diminta. */
function emailCandidates(username: string) {
  const list = [toAuthEmail(username, primary)];
  if (isEmail(username.toLowerCase())) {
    // Username berbentuk email: siapa tahu Supabase menolak domainnya (mis. TLD tidak ada).
    const alias = username.toLowerCase().replace(/@/g, ".").replace(/[^a-z0-9.]+/g, "-");
    list.push(`${alias}@${primary}`, `${alias}@${fallback}`);
  } else {
    list.push(toAuthEmail(username, fallback));
  }
  return [...new Set(list)];
}

async function findProfile(a: (typeof ACCOUNTS)[number]): Promise<ProfileRow | null> {
  const key = escapeLike(a.username.toLowerCase());
  for (const column of ["username", "email"] as const) {
    const { data, error } = await admin
      .from("profiles").select("id, username, email, role, is_active").ilike(column, key).limit(1);
    if (error) throw new Error(`Gagal membaca profiles (sudah menjalankan 0001_schema.sql?): ${error.message}`);
    if (data?.[0]) return data[0] as ProfileRow;
  }
  return null;
}

async function findAuthUserIdByEmail(email: string): Promise<string | null> {
  for (let page = 1; page <= 20; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw new Error(`Gagal membaca daftar user Auth: ${error.message}`);
    const hit = data.users.find((u) => u.email?.toLowerCase() === email.toLowerCase());
    if (hit) return hit.id;
    if (data.users.length < 200) break;
  }
  return null;
}

async function repair(a: (typeof ACCOUNTS)[number]): Promise<string> {
  let profile = await findProfile(a);
  let authId = profile?.id ?? null;

  // Profil tidak ada, tapi user Auth mungkin sudah ada (mis. seed gagal di tengah jalan).
  if (!authId) {
    for (const email of emailCandidates(a.username)) {
      authId = await findAuthUserIdByEmail(email);
      if (authId) break;
    }
  }

  if (authId) {
    const { data: cur, error: getErr } = await admin.auth.admin.getUserById(authId);
    if (getErr || !cur.user) throw new Error(`User Auth ${a.username} tidak terbaca: ${getErr?.message}`);
    const { error } = await admin.auth.admin.updateUserById(authId, {
      password: a.password,
      email_confirm: true,
      ban_duration: "none",
      app_metadata: { ...cur.user.app_metadata, username: a.username, role: a.role, must_change_password: true },
    });
    if (error) throw new Error(`Gagal memperbarui ${a.username}: ${error.message}`);
    const authEmail = cur.user.email!;

    const { data: existing } = await admin.from("profiles").select("id").eq("id", authId).maybeSingle();
    const fields = { username: a.username, email: authEmail, role: a.role, is_active: true, must_change_password: true };
    const { error: pErr } = existing
      ? await admin.from("profiles").update(fields).eq("id", authId)
      : await admin.from("profiles").insert({ id: authId, ...fields });
    if (pErr) throw new Error(`Gagal memperbarui profil ${a.username}: ${pErr.message}`);

    const was = profile && profile.username.toLowerCase() !== a.username.toLowerCase() ? ` (username lama: ${profile.username})` : "";
    console.log(`✔ ${a.username}: akun ada, password direset${was} → ${authEmail}`);
    return authEmail;
  }

  let lastError = "";
  for (const email of emailCandidates(a.username)) {
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password: a.password,
      email_confirm: true,
      app_metadata: { username: a.username, role: a.role, must_change_password: true },
    });
    if (!error && data.user) {
      console.log(`✔ ${a.username}: dibuat (${a.role}) → ${email}`);
      return email;
    }
    lastError = error?.message ?? "Gagal membuat akun.";
    console.warn(`  email ${email} ditolak (${lastError}), mencoba berikutnya…`);
  }
  throw new Error(
    `Gagal membuat ${a.username}: ${lastError}\n` +
      `  Gunakan alternatif SQL: supabase/migrations/0002_fix_login_accounts.sql (lewat SQL Editor).`,
  );
}

/** Meniru halaman login: cari profil dari username, lalu signInWithPassword dengan email profil. */
async function verifyLogin(a: (typeof ACCOUNTS)[number]) {
  const prof = await findProfile(a);
  if (!prof?.email) throw new Error(`Profil ${a.username} tidak ditemukan setelah perbaikan.`);
  if (prof.username.toLowerCase() !== a.username.toLowerCase()) {
    throw new Error(`Username profil '${prof.username}' tidak sama dengan '${a.username}'.`);
  }
  const client = createClient(url!, anonKey!, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await client.auth.signInWithPassword({ email: prof.email, password: a.password });
  if (error || !data.user) throw new Error(`Login ${a.username} MASIH gagal: ${error?.message}`);
  const { data: me, error: mErr } = await client.from("profiles").select("username, role, is_active").eq("id", data.user.id).single();
  if (mErr) throw new Error(`Profil ${a.username} tidak terbaca lewat RLS: ${mErr.message}`);
  if (me.role !== a.role || !me.is_active) throw new Error(`Profil ${a.username} tidak sesuai: ${JSON.stringify(me)}`);
  await client.auth.signOut();
  console.log(`✔ login ${a.username} berhasil, role=${me.role}`);
}

async function main() {
  let failed = 0;
  for (const a of ACCOUNTS) {
    try {
      await repair(a);
      await verifyLogin(a);
    } catch (e) {
      failed++;
      console.error("✖", e instanceof Error ? e.message : e);
    }
  }
  if (failed) process.exit(1);
  console.log("\nSelesai. Login di halaman web memakai username & password di atas.");
  console.log("Akun tetap ditandai wajib ganti password pada login pertama (perilaku awal aplikasi).");
}

main().catch((e) => {
  console.error("✖", e.message ?? e);
  process.exit(1);
});
