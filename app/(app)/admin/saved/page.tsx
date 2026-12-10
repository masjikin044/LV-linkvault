import Link from "next/link";
import { requireAdmin } from "@/lib/auth/guards";
import { createAdminClient } from "@/lib/supabase/admin";
import { CatalogView } from "@/components/CatalogView";
import { PageHeader } from "@/components/PageHeader";

export const metadata = { title: "Saved & Analytics" };

export default async function AdminSaved({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const me = await requireAdmin();
  // Analitik agregat lintas user hanya lewat service role setelah admin terverifikasi.
  const db = createAdminClient();
  const { data: rows } = await db.from("bookmarks").select("link_id, user_id, link:links(title)");
  const per = new Map<string, { title: string; n: number }>();
  const savers = new Set<string>();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  for (const r of (rows ?? []) as any[]) {
    savers.add(r.user_id);
    const cur = per.get(r.link_id) ?? { title: r.link?.title ?? "—", n: 0 };
    per.set(r.link_id, { ...cur, n: cur.n + 1 });
  }
  const top = [...per.entries()].sort((a, b) => b[1].n - a[1].n).slice(0, 5);

  return (
    <div>
      <PageHeader title="Saved & Analytics" description="Ringkasan simpanan seluruh akun, dan daftar simpanan pribadi Anda." />
      <section className="mb-10 grid gap-4 md:grid-cols-3" aria-label="Analitik">
        <div className="panel p-5"><p className="text-3xl font-semibold">{rows?.length ?? 0}</p><p className="text-sm text-vault-muted">Total simpanan</p></div>
        <div className="panel p-5"><p className="text-3xl font-semibold">{savers.size}</p><p className="text-sm text-vault-muted">Akun yang menyimpan</p></div>
        <div className="panel p-5 md:row-span-1">
          <p className="mb-2 text-sm font-medium">Paling banyak disimpan</p>
          {top.length === 0 ? <p className="text-sm text-vault-muted">Belum ada data.</p> : (
            <ol className="space-y-1 text-sm">
              {top.map(([id, v]) => (
                <li key={id} className="flex justify-between gap-3"><Link href={`/resources/${id}`} className="truncate hover:underline">{v.title}</Link><span className="text-vault-muted">{v.n}</span></li>
              ))}
            </ol>
          )}
        </div>
      </section>
      <h2 className="mb-4 text-lg font-semibold">Simpanan saya</h2>
      <CatalogView profile={me} searchParams={await searchParams} scope="saved" emptyText="Belum ada resource yang Anda simpan." />
    </div>
  );
}
