import Link from "next/link";
import { BookOpen, FolderTree, Globe, Lock, Shield, Users } from "lucide-react";
import { requireAdmin } from "@/lib/auth/guards";
import { createClient } from "@/lib/supabase/server";
import { fetchLinks, fetchSavedIds } from "@/lib/data/links";
import { fetchAdminFormData } from "@/lib/data/links";
import { AdminLinkProvider } from "@/components/AdminLinkProvider";
import { PageHeader } from "@/components/PageHeader";
import { ResourceGrid } from "@/components/ResourceGrid";
import { ACTION_LABELS } from "@/lib/constants";

export const metadata = { title: "Admin Dashboard" };

export default async function AdminDashboard() {
  const me = await requireAdmin();
  const supabase = await createClient();
  const count = async (table: string, f?: (q: any) => any) => { // eslint-disable-line @typescript-eslint/no-explicit-any
    let q = supabase.from(table).select("id", { count: "exact", head: true });
    if (f) q = f(q);
    return (await q).count ?? 0;
  };

  const [total, pub, priv, users, admins, cats, recent, saved, logs, formData] = await Promise.all([
    count("links"),
    count("links", (q) => q.eq("visibility", "public")),
    count("links", (q) => q.eq("visibility", "private")),
    count("profiles", (q) => q.eq("role", "user")),
    count("profiles", (q) => q.eq("role", "admin")),
    count("categories"),
    fetchLinks(supabase, { sort: "newest" }, { limit: 4 }),
    fetchSavedIds(supabase, me.id),
    supabase.from("activity_logs").select("id, action, created_at, metadata, actor:profiles(username)").order("created_at", { ascending: false }).limit(8),
    fetchAdminFormData(supabase),
  ]);

  const stats = [
    { label: "Total resource", value: total, icon: BookOpen },
    { label: "Public", value: pub, icon: Globe },
    { label: "Private", value: priv, icon: Lock },
    { label: "User", value: users, icon: Users },
    { label: "Admin", value: admins, icon: Shield },
    { label: "Kategori", value: cats, icon: FolderTree },
  ];

  return (
    <div>
      <PageHeader title="Admin Dashboard" description={`Selamat datang, ${me.username}.`} />
      <div className="mb-8 grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
        {stats.map((s) => (
          <div key={s.label} className="panel p-4">
            <s.icon className="mb-3 h-4 w-4 text-vault-muted" aria-hidden />
            <p className="text-2xl font-semibold">{s.value}</p>
            <p className="text-xs text-vault-muted">{s.label}</p>
          </div>
        ))}
      </div>

      <section className="mb-10" aria-labelledby="recent">
        <div className="mb-3 flex items-center justify-between">
          <h2 id="recent" className="text-lg font-semibold">Resource terbaru</h2>
          <Link href="/admin/links" className="text-sm text-vault-muted hover:text-vault-text">Kelola semua</Link>
        </div>
        <AdminLinkProvider data={formData}>
          <ResourceGrid links={recent} savedIds={new Set(saved)} />
        </AdminLinkProvider>
      </section>

      <section aria-labelledby="act">
        <div className="mb-3 flex items-center justify-between">
          <h2 id="act" className="text-lg font-semibold">Aktivitas terbaru</h2>
          <Link href="/admin/logs" className="text-sm text-vault-muted hover:text-vault-text">Lihat semua</Link>
        </div>
        <ul className="panel divide-y divide-vault-border">
          {(logs.data ?? []).length === 0 && <li className="px-5 py-6 text-sm text-vault-muted">Belum ada aktivitas.</li>}
          {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
          {(logs.data ?? []).map((l: any) => (
            <li key={l.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-sm">
              <span><strong className="font-medium">{l.actor?.username ?? "—"}</strong> · {ACTION_LABELS[l.action] ?? l.action}{l.metadata?.title ? ` · ${l.metadata.title}` : ""}</span>
              <time className="text-xs text-vault-muted" dateTime={l.created_at}>{new Date(l.created_at).toLocaleString("id-ID")}</time>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
