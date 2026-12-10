import Link from "next/link";
import { requireAdmin } from "@/lib/auth/guards";
import { createClient } from "@/lib/supabase/server";
import { ACTION_LABELS } from "@/lib/constants";
import { PageHeader } from "@/components/PageHeader";

export const metadata = { title: "Activity Logs" };
const PAGE = 50;

export default async function LogsPage({ searchParams }: { searchParams: Promise<{ page?: string; action?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const page = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);
  const action = sp.action && sp.action in ACTION_LABELS ? sp.action : "";

  const supabase = await createClient();
  let q = supabase
    .from("activity_logs")
    .select("id, action, entity_type, metadata, created_at, actor:profiles(username)", { count: "exact" })
    .order("created_at", { ascending: false })
    .range((page - 1) * PAGE, page * PAGE - 1);
  if (action) q = q.eq("action", action);
  const { data, count } = await q;
  const pages = Math.max(1, Math.ceil((count ?? 0) / PAGE));
  const href = (p: number) => `/admin/logs?${new URLSearchParams({ ...(action ? { action } : {}), page: String(p) })}`;

  return (
    <div>
      <PageHeader title="Activity Logs" description="Catatan aktivitas admin dan user. Password dan data rahasia tidak pernah dicatat." />
      <form className="mb-4 flex items-center gap-2" action="/admin/logs">
        <select name="action" defaultValue={action} aria-label="Filter aktivitas" className="input w-auto">
          <option value="">Semua aktivitas</option>
          {Object.entries(ACTION_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <button className="btn btn-ghost" type="submit">Terapkan</button>
      </form>
      <div className="panel overflow-x-auto">
        <table className="w-full min-w-[40rem] text-left text-sm">
          <thead className="border-b border-vault-border text-xs uppercase tracking-wide text-vault-muted">
            <tr>{["Waktu", "Pelaku", "Aktivitas", "Detail"].map((h) => <th key={h} scope="col" className="px-4 py-3 font-medium">{h}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-vault-border">
            {(data ?? []).length === 0 && <tr><td colSpan={4} className="px-4 py-10 text-center text-vault-muted">Belum ada aktivitas.</td></tr>}
            {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
            {(data ?? []).map((l: any) => (
              <tr key={l.id}>
                <td className="whitespace-nowrap px-4 py-3 text-vault-muted">{new Date(l.created_at).toLocaleString("id-ID")}</td>
                <td className="px-4 py-3">{l.actor?.username ?? "—"}</td>
                <td className="px-4 py-3">{ACTION_LABELS[l.action] ?? l.action}</td>
                <td className="px-4 py-3 text-vault-muted">{Object.entries(l.metadata ?? {}).map(([k, v]) => `${k}: ${v}`).join(" · ")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <nav className="mt-4 flex items-center justify-between text-sm" aria-label="Halaman">
        {page > 1 ? <Link className="btn btn-ghost" href={href(page - 1)}>Sebelumnya</Link> : <span />}
        <span className="text-vault-muted">Halaman {page} dari {pages}</span>
        {page < pages ? <Link className="btn btn-ghost" href={href(page + 1)}>Berikutnya</Link> : <span />}
      </nav>
    </div>
  );
}
