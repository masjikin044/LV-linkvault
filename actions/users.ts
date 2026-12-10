"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { assertAdmin } from "@/lib/auth/guards";
import { createAdminClient } from "@/lib/supabase/admin";
import { toAuthEmail } from "@/lib/auth/identity";
import { logActivity } from "@/lib/activity";
import { USERNAME_RE } from "@/lib/constants";
import { escapeLike, isUuid } from "@/lib/validation/url";
import type { ActionResult } from "@/types/database";

const username = z.string().trim().regex(USERNAME_RE, "Username 3–64 karakter: huruf, angka, titik, _, @, atau -.");
const optionalEmail = z.union([z.literal(""), z.string().trim().email("Email tidak valid.")]).optional();
const password = z.string().min(8, "Password minimal 8 karakter.").max(72, "Password maksimal 72 karakter.");
const role = z.enum(["admin", "user"]);

const fail = (e: unknown): { ok: false; error: string } => ({
  ok: false,
  error: e instanceof Error ? e.message : "Terjadi kesalahan.",
});
const fields = (fd: FormData) => Object.fromEntries([...fd.entries()].filter(([, v]) => typeof v === "string"));

type Admin = ReturnType<typeof createAdminClient>;

async function usernameTaken(db: Admin, name: string, exceptId?: string) {
  const { data } = await db.from("profiles").select("id").ilike("username", escapeLike(name)).maybeSingle();
  return !!data && data.id !== exceptId;
}

async function ensureAnotherAdmin(db: Admin, exceptId: string) {
  const { count } = await db.from("profiles").select("id", { count: "exact", head: true })
    .eq("role", "admin").eq("is_active", true).neq("id", exceptId);
  if (!count) throw new Error("Harus tersisa minimal satu admin aktif.");
}

export async function createUserAction(fd: FormData): Promise<ActionResult> {
  try {
    const me = await assertAdmin();
    const p = z.object({ username, email: optionalEmail, password, role }).safeParse(fields(fd));
    if (!p.success) return { ok: false, error: p.error.issues[0].message };
    const v = p.data;
    const db = createAdminClient();
    if (await usernameTaken(db, v.username)) return { ok: false, error: "Username sudah dipakai." };

    const primary = process.env.INTERNAL_EMAIL_DOMAIN ?? "zcneo.local";
    const fallback = process.env.INTERNAL_EMAIL_FALLBACK_DOMAIN ?? "zcneo.app";
    const candidates = v.email ? [v.email] : [...new Set([toAuthEmail(v.username, primary), toAuthEmail(v.username, fallback)])];

    let created: { id: string } | null = null;
    let lastError = "";
    for (const email of candidates) {
      const { data, error } = await db.auth.admin.createUser({
        email,
        password: v.password,
        email_confirm: true,
        app_metadata: { username: v.username, role: v.role, must_change_password: true },
      });
      if (!error && data.user) { created = data.user; break; }
      lastError = error?.message ?? "Gagal membuat akun.";
      if (!(/email/i.test(lastError) && /(invalid|not allowed|domain)/i.test(lastError))) break;
    }
    if (!created) return { ok: false, error: lastError };

    await logActivity({ actorId: me.id, action: "user.create", entityType: "profile", entityId: created.id, metadata: { username: v.username, role: v.role } });
    revalidatePath("/admin/users");
    return { ok: true };
  } catch (e) { return fail(e); }
}

export async function updateUserAction(fd: FormData): Promise<ActionResult> {
  try {
    const me = await assertAdmin();
    const p = z.object({ id: z.string().refine(isUuid), username, email: optionalEmail, role, is_active: z.enum(["true", "false"]) }).safeParse(fields(fd));
    if (!p.success) return { ok: false, error: p.error.issues[0].message };
    const v = p.data;
    const active = v.is_active === "true";
    const db = createAdminClient();

    const { data: target } = await db.from("profiles").select("*").eq("id", v.id).maybeSingle();
    if (!target) return { ok: false, error: "User tidak ditemukan." };
    if (target.id === me.id && (v.role !== target.role || !active)) {
      return { ok: false, error: "Anda tidak dapat mengubah role atau menonaktifkan akun sendiri." };
    }
    if (target.role === "admin" && target.is_active && (v.role !== "admin" || !active)) await ensureAnotherAdmin(db, target.id);
    if (v.username.toLowerCase() !== target.username.toLowerCase() && (await usernameTaken(db, v.username, target.id))) {
      return { ok: false, error: "Username sudah dipakai." };
    }

    const newEmail = v.email && v.email !== target.email ? v.email : null;
    const { error: authErr } = await db.auth.admin.updateUserById(target.id, {
      ...(newEmail ? { email: newEmail, email_confirm: true } : {}),
      app_metadata: { role: v.role, username: v.username },
      ban_duration: active ? "none" : "876000h", // akun nonaktif juga tidak bisa memperbarui token
    });
    if (authErr) return { ok: false, error: authErr.message };

    const { error } = await db.from("profiles").update({
      username: v.username, email: newEmail ?? target.email, role: v.role, is_active: active,
    }).eq("id", target.id);
    if (error) return { ok: false, error: error.message };

    const meta = { username: v.username };
    if (v.role !== target.role) await logActivity({ actorId: me.id, action: "user.role_change", entityType: "profile", entityId: target.id, metadata: { ...meta, from: target.role, to: v.role } });
    if (active !== target.is_active) await logActivity({ actorId: me.id, action: active ? "user.activate" : "user.deactivate", entityType: "profile", entityId: target.id, metadata: meta });
    if (v.username !== target.username || newEmail) await logActivity({ actorId: me.id, action: "user.update", entityType: "profile", entityId: target.id, metadata: meta });

    revalidatePath("/", "layout");
    return { ok: true };
  } catch (e) { return fail(e); }
}

export async function resetPasswordAction(fd: FormData): Promise<ActionResult> {
  try {
    const me = await assertAdmin();
    const p = z.object({ id: z.string().refine(isUuid), password }).safeParse(fields(fd));
    if (!p.success) return { ok: false, error: p.error.issues[0].message };
    const db = createAdminClient();
    const { data: target } = await db.from("profiles").select("id, username").eq("id", p.data.id).maybeSingle();
    if (!target) return { ok: false, error: "User tidak ditemukan." };
    const { error } = await db.auth.admin.updateUserById(target.id, { password: p.data.password });
    if (error) return { ok: false, error: error.message };
    await db.from("profiles").update({ must_change_password: true }).eq("id", target.id);
    await logActivity({ actorId: me.id, action: "user.reset_password", entityType: "profile", entityId: target.id, metadata: { username: target.username } });
    revalidatePath("/admin/users");
    return { ok: true };
  } catch (e) { return fail(e); }
}

export async function deleteUserAction(id: string): Promise<ActionResult> {
  try {
    const me = await assertAdmin();
    if (!isUuid(id)) return { ok: false, error: "User tidak valid." };
    if (id === me.id) return { ok: false, error: "Anda tidak dapat menghapus akun sendiri." };
    const db = createAdminClient();
    const { data: target } = await db.from("profiles").select("id, username, role, is_active").eq("id", id).maybeSingle();
    if (!target) return { ok: false, error: "User tidak ditemukan." };
    if (target.role === "admin" && target.is_active) await ensureAnotherAdmin(db, id);
    const { error } = await db.auth.admin.deleteUser(id);
    if (error) return { ok: false, error: error.message };
    await logActivity({ actorId: me.id, action: "user.delete", entityType: "profile", entityId: id, metadata: { username: target.username } });
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (e) { return fail(e); }
}
