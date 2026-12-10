import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Profile, Role } from "@/types/database";

type AuthState =
  | { status: "anonymous" }
  | { status: "blocked" }
  | { status: "ok"; profile: Profile };

/** Sumber kebenaran sesi: getUser() memvalidasi token ke Supabase Auth, profil dibaca lewat RLS. */
export const getAuthState = cache(async (): Promise<AuthState> => {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { status: "anonymous" };
  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
  if (!profile || !profile.is_active) return { status: "blocked" };
  return { status: "ok", profile: profile as Profile };
});

export const homeFor = (role: Role) => (role === "admin" ? "/admin" : "/dashboard");

/** Untuk halaman (Server Component): redirect jika tidak berhak. */
export async function requireUser(): Promise<Profile> {
  const s = await getAuthState();
  if (s.status === "anonymous") redirect("/login");
  if (s.status === "blocked") redirect("/logout?reason=inactive");
  return (s as { status: "ok"; profile: Profile }).profile;
}

export async function requireAdmin(): Promise<Profile> {
  const p = await requireUser();
  if (p.role !== "admin") redirect("/dashboard");
  return p;
}

/** Untuk Server Action / route handler: lempar error (jangan redirect). */
export async function assertUser(): Promise<Profile> {
  const s = await getAuthState();
  if (s.status !== "ok") throw new Error("Sesi tidak valid. Silakan login kembali.");
  return s.profile;
}

export async function assertAdmin(): Promise<Profile> {
  const p = await assertUser();
  if (p.role !== "admin") throw new Error("Akses ditolak.");
  return p;
}
