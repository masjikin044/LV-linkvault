import Link from "next/link";
import { redirect } from "next/navigation";
import { Bookmark } from "lucide-react";
import { requireUser } from "@/lib/auth/guards";
import { createClient } from "@/lib/supabase/server";
import { fetchLinks, fetchSavedIds, hasActiveFilters, parseCatalogQuery } from "@/lib/data/links";
import { CatalogView } from "@/components/CatalogView";
import { ResourceGrid } from "@/components/ResourceGrid";

export const metadata = { title: "Dashboard" };

export default async function DashboardPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const profile = await requireUser();
  if (profile.role === "admin") redirect("/admin");
  const sp = await searchParams;

  const supabase = await createClient();
  const showRecent = !hasActiveFilters(parseCatalogQuery(sp));
  const [recent, saved] = await Promise.all([
    showRecent ? fetchLinks(supabase, { sort: "newest" }, { limit: 4 }) : Promise.resolve([]),
    fetchSavedIds(supabase, profile.id),
  ]);

  return (
    <div>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Halo, {profile.username}</h1>
          <p className="mt-1 text-sm text-vault-muted">Temukan resource public dan private yang diizinkan untuk Anda.</p>
        </div>
        <Link href="/saved" className="btn btn-ghost"><Bookmark className="h-4 w-4" /> {saved.length} tersimpan</Link>
      </div>

      {showRecent && recent.length > 0 && (
        <section className="mb-10" aria-labelledby="recent">
          <h2 id="recent" className="mb-3 text-lg font-semibold">Resource terbaru</h2>
          <ResourceGrid links={recent} savedIds={new Set(saved)} />
        </section>
      )}

      <section aria-labelledby="all">
        <h2 id="all" className="mb-4 text-lg font-semibold">Semua resource</h2>
        <CatalogView profile={profile} searchParams={sp} />
      </section>
    </div>
  );
}
