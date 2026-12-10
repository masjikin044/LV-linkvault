import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink, Lock } from "lucide-react";
import { requireUser } from "@/lib/auth/guards";
import { createClient } from "@/lib/supabase/server";
import { fetchLinkById, fetchSavedIds } from "@/lib/data/links";
import { isUuid } from "@/lib/validation/url";
import { resolveIconSrc } from "@/lib/icon-src";
import { RESOURCE_TYPE_LABELS } from "@/lib/constants";
import { BookmarkButton } from "@/components/BookmarkButton";
import { ResourceIcon } from "@/components/ResourceIcon";
import { TagBadge } from "@/components/TagBadge";

export default async function ResourceDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const profile = await requireUser();
  if (!isUuid(id)) notFound();
  const supabase = await createClient();
  // RLS: resource private yang tidak diizinkan akan "tidak ditemukan".
  const link = await fetchLinkById(supabase, id);
  if (!link) notFound();
  const saved = (await fetchSavedIds(supabase, profile.id)).includes(id);

  let allowed: string[] = [];
  if (profile.role === "admin" && link.visibility === "private") {
    const { data } = await supabase.from("link_permissions").select("user:profiles(username)").eq("link_id", id);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    allowed = (data ?? []).map((r: any) => r.user?.username).filter(Boolean);
  }

  const back = profile.role === "admin" ? "/admin/links" : "/dashboard";
  const meta: [string, string][] = [
    ["Tipe", RESOURCE_TYPE_LABELS[link.resource_type]],
    ["Kategori", link.category?.name ?? "—"],
    ["Visibilitas", link.visibility === "private" ? "Private" : "Public"],
    ["Ditambahkan", new Date(link.created_at).toLocaleDateString("id-ID", { dateStyle: "long" })],
  ];

  return (
    <div className="mx-auto max-w-3xl">
      <Link href={back} className="mb-5 inline-flex items-center gap-1.5 text-sm text-vault-muted hover:text-vault-text">
        <ArrowLeft className="h-4 w-4" /> Kembali
      </Link>
      <article className="panel overflow-hidden">
        <div className="flex items-start gap-5 bg-gradient-to-br from-vault-raised via-vault-card to-vault-panel p-6">
          <ResourceIcon src={resolveIconSrc(link)} type={link.resource_type} size={72} />
          <div className="min-w-0 flex-1">
            <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
              <span className="break-words">{link.title}</span>
              {link.visibility === "private" && <Lock className="h-4 w-4 shrink-0 text-vault-muted" aria-label="Private" />}
            </h1>
            <p className="mt-1 break-all text-sm text-vault-muted">{link.url}</p>
          </div>
        </div>
        <div className="space-y-6 p-6">
          <p className="whitespace-pre-line text-sm leading-relaxed">{link.description || "Tanpa deskripsi."}</p>
          {link.tags.length > 0 && <div className="flex flex-wrap gap-1.5">{link.tags.map((t) => <TagBadge key={t.id} tag={t} />)}</div>}
          <dl className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
            {meta.map(([k, v]) => (
              <div key={k}><dt className="text-vault-muted">{k}</dt><dd className="mt-0.5 font-medium">{v}</dd></div>
            ))}
          </dl>
          {allowed.length > 0 && (
            <p className="text-sm text-vault-muted">Akses private: <span className="text-vault-text">{allowed.join(", ")}</span></p>
          )}
          <div className="flex flex-wrap gap-2">
            <a href={link.url} target="_blank" rel="noopener noreferrer" className="btn btn-primary"><ExternalLink className="h-4 w-4" /> Buka link</a>
            <BookmarkButton linkId={link.id} initial={saved} labelled />
          </div>
        </div>
      </article>
    </div>
  );
}
