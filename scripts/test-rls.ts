/**
 * Uji RLS terhadap Supabase sungguhan. Jalankan setelah schema + seed: npm run test:rls
 * Membuat data bertanda "__rls_test__" lalu menghapusnya kembali.
 */
import { config } from "dotenv";
import { createClient, SupabaseClient } from "@supabase/supabase-js";

config({ path: ".env.local" });
const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const svc = process.env.SUPABASE_SERVICE_ROLE_KEY!;
if (!url || !anon || !svc) { console.error("✖ .env.local belum lengkap"); process.exit(1); }

const opts = { auth: { persistSession: false, autoRefreshToken: false } };
const service = createClient(url, svc, opts);
const P = "__rls_test__";
let failed = 0;
const check = (name: string, ok: boolean, detail = "") => {
  console.log(`${ok ? "✔" : "✖"} ${name}${ok ? "" : ` ${detail}`}`);
  if (!ok) failed++;
};

async function login(username: string, password: string): Promise<{ db: SupabaseClient; id: string }> {
  const { data: prof } = await service.from("profiles").select("email").ilike("username", username).single();
  const db = createClient(url, anon, opts);
  const { data, error } = await db.auth.signInWithPassword({ email: prof!.email!, password });
  if (error) throw new Error(`login ${username}: ${error.message}`);
  return { db, id: data.user.id };
}

async function main() {
  const adminS = await login("admin@zorcaa.neo", "admin123").catch(() => null);
  const userS = await login("user", "12345678");
  const anonDb = createClient(url, anon, opts);
  if (!adminS) console.warn("! password admin sudah diganti, tes sisi admin dilewati");

  // --- fixture (service role) ---
  const mk = async (suffix: string, visibility: string) =>
    (await service.from("links").insert({ title: `${P}${suffix}`, url: "https://example.com", visibility }).select("id").single()).data!.id as string;
  const pub = await mk("pub", "public");
  const privNo = await mk("priv_no", "private");
  const privYes = await mk("priv_yes", "private");
  await service.from("link_permissions").insert({ link_id: privYes, user_id: userS.id });
  const tag = (await service.from("tags").insert({ name: `${P}tag`, slug: `${P}tag` }).select("id").single()).data!.id as string;
  await service.from("link_tags").insert({ link_id: privNo, tag_id: tag });

  try {
    const titles = async (db: SupabaseClient) =>
      ((await db.from("links").select("title").like("title", `${P}%`)).data ?? []).map((r) => r.title).sort();

    check("anon tidak melihat link apa pun", (await titles(anonDb)).length === 0);
    check("user melihat public + private yang diizinkan, bukan private lain",
      JSON.stringify(await titles(userS.db)) === JSON.stringify([`${P}priv_yes`, `${P}pub`]));
    check("link_tags dari link private terlarang tidak bocor",
      ((await userS.db.from("link_tags").select("id").eq("link_id", privNo)).data ?? []).length === 0);
    if (adminS) check("admin melihat semua (3)", (await titles(adminS.db)).length === 3);

    const roleUp = await userS.db.from("profiles").update({ role: "admin" }).eq("id", userS.id);
    check("user tidak bisa menaikkan role sendiri", !!roleUp.error);
    check("user tidak bisa membuat tag", !!(await userS.db.from("tags").insert({ name: `${P}x`, slug: `${P}x` })).error);
    check("user tidak bisa membuat link", !!(await userS.db.from("links").insert({ title: `${P}x`, url: "https://x.com" })).error);
    check("user tidak bisa memberi izin ke dirinya",
      !!(await userS.db.from("link_permissions").insert({ link_id: privNo, user_id: userS.id })).error);
    check("user tidak bisa membaca activity_logs", ((await userS.db.from("activity_logs").select("id")).data ?? []).length === 0);
    check("user hanya melihat profilnya sendiri", ((await userS.db.from("profiles").select("id")).data ?? []).length === 1);

    check("bookmark private tanpa izin ditolak", !!(await userS.db.from("bookmarks").insert({ user_id: userS.id, link_id: privNo })).error);
    check("bookmark public berhasil", !(await userS.db.from("bookmarks").insert({ user_id: userS.id, link_id: pub })).error);
    check("bookmark private berizin berhasil", !(await userS.db.from("bookmarks").insert({ user_id: userS.id, link_id: privYes })).error);
    check("tidak bisa bookmark atas nama user lain", !!(await userS.db.from("bookmarks").insert({ user_id: "00000000-0000-0000-0000-000000000000", link_id: pub })).error);
    if (adminS) check("admin tidak membaca bookmark user lain",
      ((await adminS.db.from("bookmarks").select("id").eq("user_id", userS.id)).data ?? []).length === 0);

    await service.from("link_permissions").delete().eq("link_id", privYes).eq("user_id", userS.id);
    check("izin dicabut → bookmark private tidak terlihat lagi",
      ((await userS.db.from("bookmarks").select("id")).data ?? []).length === 1);

    check("warna HEX tidak valid ditolak database",
      !!(await service.from("tags").insert({ name: `${P}bad`, slug: `${P}bad`, background_color: "red" })).error);

    await service.from("profiles").update({ is_active: false }).eq("id", userS.id);
    check("user nonaktif tidak melihat apa pun", (await titles(userS.db)).length === 0);
    await service.from("profiles").update({ is_active: true }).eq("id", userS.id);
  } finally {
    await service.from("bookmarks").delete().eq("user_id", userS.id);
    await service.from("links").delete().like("title", `${P}%`);
    await service.from("tags").delete().like("name", `${P}%`);
    await service.from("profiles").update({ is_active: true }).eq("id", userS.id);
  }
  console.log(failed ? `\n${failed} tes gagal` : "\nSemua tes RLS lulus");
  process.exit(failed ? 1 : 0);
}
main().catch((e) => { console.error("✖", e.message ?? e); process.exit(1); });
