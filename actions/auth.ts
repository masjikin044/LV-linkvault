"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { assertUser, homeFor } from "@/lib/auth/guards";
import { logActivity } from "@/lib/activity";
import type { Profile } from "@/types/database";

export type FormState = { error?: string; ok?: boolean } | undefined;

const loginSchema = z.object({
  username: z.string().trim().min(1).max(100),
  password: z.string().min(1).max(200),
});

const escapeLike = (v: string) => v.replace(/[\\%_]/g, (m) => `\\${m}`);

export async function loginAction(_: FormState, formData: FormData): Promise<FormState> {
  const parsed = loginSchema.safeParse({
    username: formData.get("username"),
    password: formData.get("password"),
  });
  if (!parsed.success) return { error: "Username dan password wajib diisi." };
  const { username, password } = parsed.data;
  const generic = { error: "Username atau password salah." };

  // Username → email autentikasi dicari di server dengan service role (tidak terekspos ke client).
  const { data: prof, error: profErr } = await createAdminClient()
    .from("profiles")
    .select("id, email, role, is_active, must_change_password")
    .ilike("username", escapeLike(username))
    .maybeSingle();
  // Pesan ke pengguna tetap generik; penyebab asli hanya dicatat di terminal server (tanpa password).
  if (profErr) console.error("[login] gagal membaca profiles (cek URL & SUPABASE_SERVICE_ROLE_KEY di .env.local):", profErr.message);
  else if (!prof?.email) console.error(`[login] username '${username}' tidak ada di tabel profiles`);
  if (!prof?.email) return generic;

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email: prof.email, password });
  if (error) {
    console.error(`[login] Supabase Auth menolak ${prof.email}: ${error.message} (status ${error.status ?? "?"})`);
    return generic;
  }

  if (!prof.is_active) {
    await supabase.auth.signOut();
    return { error: "Akun Anda dinonaktifkan. Hubungi admin." };
  }

  await logActivity({ actorId: prof.id, action: "auth.login", entityType: "profile", entityId: prof.id });
  redirect(prof.must_change_password ? "/change-password" : homeFor(prof.role));
}

export async function logoutAction() {
  try {
    const p = await assertUser();
    await logActivity({ actorId: p.id, action: "auth.logout", entityType: "profile", entityId: p.id });
  } catch {
    /* sesi sudah tidak valid: lanjut keluar */
  }
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

const pwSchema = z
  .object({
    current: z.string().min(1, "Password saat ini wajib diisi."),
    next: z.string().min(8, "Password baru minimal 8 karakter.").max(72, "Password terlalu panjang."),
    confirm: z.string(),
  })
  .refine((v) => v.next === v.confirm, { message: "Konfirmasi password tidak sama.", path: ["confirm"] })
  .refine((v) => v.next !== v.current, { message: "Password baru harus berbeda.", path: ["next"] });

export async function changePasswordAction(_: FormState, formData: FormData): Promise<FormState> {
  let profile: Profile;
  try {
    profile = await assertUser();
  } catch {
    redirect("/login");
  }
  const parsed = pwSchema.safeParse({
    current: formData.get("current"),
    next: formData.get("next"),
    confirm: formData.get("confirm"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { error: reauth } = await supabase.auth.signInWithPassword({
    email: profile.email!,
    password: parsed.data.current,
  });
  if (reauth) return { error: "Password saat ini salah." };

  const { error } = await supabase.auth.updateUser({ password: parsed.data.next });
  if (error) return { error: error.message };

  await createAdminClient().from("profiles").update({ must_change_password: false }).eq("id", profile.id);
  await logActivity({ actorId: profile.id, action: "auth.password_change", entityType: "profile", entityId: profile.id });

  if (profile.must_change_password) redirect(homeFor(profile.role));
  return { ok: true };
}
