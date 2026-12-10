import { requireAdmin } from "@/lib/auth/guards";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/PageHeader";
import { UserManagement, type UserRow } from "@/components/UserManagement";

export const metadata = { title: "Management User" };

export default async function UsersPage() {
  const me = await requireAdmin();
  const supabase = await createClient();
  const [{ data: profiles }, { data: perms }] = await Promise.all([
    supabase.from("profiles").select("id, username, email, role, is_active, created_at").order("created_at"),
    supabase.from("link_permissions").select("user_id, link:links(id, title)"),
  ]);
  const access = new Map<string, { id: string; title: string }[]>();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  for (const p of (perms ?? []) as any[]) if (p.link) access.set(p.user_id, [...(access.get(p.user_id) ?? []), p.link]);
  const rows: UserRow[] = (profiles ?? []).map((u) => ({ ...u, access: access.get(u.id) ?? [] }));

  return (
    <div>
      <PageHeader title="Management User" description="Tambah, ubah, nonaktifkan, dan reset password pengguna." />
      <UserManagement users={rows} currentUserId={me.id} />
    </div>
  );
}
