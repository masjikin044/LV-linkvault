"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, Search, Tag as TagIcon } from "lucide-react";
import { TagBadge } from "@/components/TagBadge";
import type { Tag } from "@/types/database";

/** Pilih beberapa tag sekaligus (AND), dengan pencarian nama tag. */
export function TagFilter({ tags, selected, onChange }: { tags: Tag[]; selected: string[]; onChange: (ids: string[]) => void }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", esc); };
  }, [open]);

  const list = tags.filter((t) => t.name.toLowerCase().includes(q.trim().toLowerCase()));
  const toggle = (id: string) => onChange(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);

  return (
    <div ref={ref} className="relative">
      <button type="button" className="btn btn-ghost" aria-expanded={open} aria-haspopup="listbox" onClick={() => setOpen((o) => !o)}>
        <TagIcon className="h-4 w-4" /> Tags{selected.length > 0 && ` (${selected.length})`} <ChevronDown className="h-3.5 w-3.5" />
      </button>
      {open && (
        <div className="absolute left-0 z-30 mt-2 w-72 rounded-2xl border border-vault-border bg-vault-panel p-3 shadow-xl">
          <div className="relative mb-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-vault-muted" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari tag…" aria-label="Cari tag" className="input py-2 pl-9" autoFocus />
          </div>
          <div className="max-h-56 space-y-1 overflow-y-auto" role="listbox" aria-multiselectable>
            {list.length === 0 && <p className="px-2 py-3 text-center text-sm text-vault-muted">Tag tidak ditemukan.</p>}
            {list.map((t) => (
              <label key={t.id} className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 hover:bg-vault-raised">
                <input type="checkbox" checked={selected.includes(t.id)} onChange={() => toggle(t.id)} className="h-4 w-4 accent-[rgb(var(--v-silver))]" />
                <TagBadge tag={t} />
              </label>
            ))}
          </div>
          {selected.length > 0 && (
            <button type="button" onClick={() => onChange([])} className="mt-2 w-full rounded-lg py-1.5 text-xs text-vault-muted hover:text-vault-text">Hapus pilihan tag</button>
          )}
        </div>
      )}
    </div>
  );
}
