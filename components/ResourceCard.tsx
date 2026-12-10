"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Copy, CopyPlus, ExternalLink, Eye, Lock, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { BookmarkButton } from "@/components/BookmarkButton";
import { ResourceIcon } from "@/components/ResourceIcon";
import { TagList } from "@/components/TagBadge";
import { useLinkAdmin } from "@/components/AdminLinkProvider";
import { useToast } from "@/components/ToastNotification";
import { RESOURCE_TYPE_LABELS } from "@/lib/constants";
import { RESOURCE_TYPE_ICONS } from "@/lib/icons";
import { resolveIconSrc } from "@/lib/icon-src";
import type { CardLink } from "@/types/database";

function CardMenu({ link }: { link: CardLink }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const admin = useLinkAdmin();
  const { toast } = useToast();

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", esc); };
  }, [open]);

  const item = "flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm hover:bg-vault-raised";
  const run = (fn: () => void) => () => { setOpen(false); fn(); };

  async function copy() {
    try { await navigator.clipboard.writeText(link.url); toast("URL disalin"); }
    catch { toast("Tidak dapat menyalin URL", "error"); }
  }

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Menu resource"
        className="flex h-8 w-8 items-center justify-center rounded-lg border border-vault-border bg-vault-panel/80 text-vault-muted backdrop-blur transition hover:text-vault-text"
      >
        <MoreHorizontal className="h-4 w-4" />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 z-30 mt-2 w-48 rounded-xl border border-vault-border bg-vault-panel p-1.5 shadow-xl">
          <a role="menuitem" href={link.url} target="_blank" rel="noopener noreferrer" className={item} onClick={() => setOpen(false)}>
            <ExternalLink className="h-4 w-4" /> Buka link
          </a>
          <Link role="menuitem" href={`/resources/${link.id}`} className={item}><Eye className="h-4 w-4" /> Detail</Link>
          <button role="menuitem" type="button" className={item} onClick={run(copy)}><Copy className="h-4 w-4" /> Salin URL</button>
          {admin && (
            <>
              <div className="my-1 border-t border-vault-border" />
              <button role="menuitem" type="button" className={item} onClick={run(() => admin.openEdit(link))}><Pencil className="h-4 w-4" /> Edit</button>
              <button role="menuitem" type="button" className={item} onClick={run(() => admin.openDuplicate(link))}><CopyPlus className="h-4 w-4" /> Duplicate</button>
              <button role="menuitem" type="button" className={`${item} text-vault-danger`} onClick={run(() => admin.confirmDelete(link))}><Trash2 className="h-4 w-4" /> Delete</button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * Kartu resource. Tata letak: ikon kiri atas, bookmark + menu ⋯ kanan atas (area gambar),
 * lalu judul, deskripsi, dan tags di paling bawah. Dipakai identik oleh admin dan user.
 */
export function ResourceCard({ link, saved }: { link: CardLink; saved: boolean }) {
  const TypeIcon = RESOURCE_TYPE_ICONS[link.resource_type];
  return (
    <article className="group flex h-full flex-col rounded-2xl border border-vault-border bg-vault-card shadow-card transition duration-200 hover:-translate-y-0.5 hover:border-vault-silver/40">
      <div className="relative h-36 shrink-0 rounded-t-2xl bg-gradient-to-br from-vault-raised via-vault-card to-vault-panel">
        {/* Seluruh area gambar membuka link; kontrol di atasnya tetap bisa diklik. */}
        <a href={link.url} target="_blank" rel="noopener noreferrer" aria-label={`Buka ${link.title}`} className="absolute inset-0 rounded-t-2xl" />
        <div className="pointer-events-none absolute left-3 top-3">
          <ResourceIcon src={resolveIconSrc(link)} type={link.resource_type} size={48} />
        </div>
        <div className="absolute right-3 top-3 flex items-center gap-1.5">
          <BookmarkButton linkId={link.id} initial={saved} />
          <CardMenu link={link} />
        </div>
        <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2 text-xs text-vault-muted">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-vault-border bg-vault-panel/70 px-2.5 py-1 backdrop-blur">
            <TypeIcon className="h-3 w-3" aria-hidden /> {RESOURCE_TYPE_LABELS[link.resource_type]}
          </span>
          {link.visibility === "private" && (
            <span className="inline-flex items-center gap-1 rounded-full border border-vault-border bg-vault-panel/70 px-2.5 py-1 backdrop-blur">
              <Lock className="h-3 w-3" aria-hidden /> Private
            </span>
          )}
        </div>
      </div>
      <div className="flex flex-1 flex-col p-4">
        <h3 className="line-clamp-1 font-semibold">
          <Link href={`/resources/${link.id}`} className="hover:underline">{link.title}</Link>
        </h3>
        {link.category && <p className="mt-0.5 line-clamp-1 text-xs text-vault-muted">{link.category.name}</p>}
        <p className="mt-1.5 line-clamp-2 min-h-[2.5rem] text-sm text-vault-muted">{link.description || "Tanpa deskripsi."}</p>
        <div className="mt-auto pt-3"><TagList tags={link.tags} /></div>
      </div>
    </article>
  );
}
