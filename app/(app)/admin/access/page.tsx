import { requireAdmin } from "@/lib/auth/guards";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/PageHeader";
import { PrivateAccessManager } from "@/components/PrivateAccessManager";

export const metadata = { title: "Private Access" };

export default async function AccessPage() {
  await requireAdmin();
  const supabase = await createClient();
  const [links, users, perms] = await Promise.all([
    supabase.from("links").select("id, title").eq("visibility", "private").order("title"),
    supabase.from("profiles").select("id, username, is_active").eq("role", "user").order("username"),
    supabase.from("link_permissions").select("link_id, user_id"),
  ]);
  return (
    <div>
      <PageHeader title="Private Access" description="Atur user mana yang boleh membuka tiap resource private." />
      <PrivateAccessManager
        links={links.data ?? []}
        users={users.data ?? []}
        granted={(perms.data ?? []).map((p) => `${p.link_id}:${p.user_id}`)}
      />
    </div>
  );
}
