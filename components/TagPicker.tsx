"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { TagBadge } from "@/components/TagBadge";
import { DEFAULT_TAG_BG, DEFAULT_TAG_FG } from "@/lib/constants";
import { slugify } from "@/lib/validation/url";
import type { Tag } from "@/types/database";

/** Pilih banyak tag yang ada, atau buat tag baru, dengan preview warna sebelum disimpan. */
export function TagPicker({
  allTags, selectedIds, newNames, onChange,
}: {
  allTags: Tag[]; selectedIds: string[]; newNames: string[];
  onChange: (ids: string[], names: string[]) => void;
}) {
  const [q, setQ] = useState("");
  const query = q.trim();
  const selected = allTags.filter((t) => selectedIds.includes(t.id));
  const exact = allTags.find((t) => t.name.toLowerCase() === query.toLowerCase());
  const suggestions = allTags
    .filter((t) => !selectedIds.includes(t.id) && t.name.toLowerCase().includes(query.toLowerCase()))
    .slice(0, 12);

  const addExisting = (id: string) => { onChange([...new Set([...selectedIds, id])], newNames); setQ(""); };
  function addNew() {
    if (!query) return;
    if (exact) return addExisting(exact.id);
    if (newNames.some((n) => slugify(n) === slugify(query))) { setQ(""); return; }
    onChange(selectedIds, [...newNames, query.slice(0, 40)]);
    setQ("");
  }

  return (
    <div>
      <span className="label">Tags</span>
      <div className="mb-2 flex min-h-[1.75rem] flex-wrap gap-1.5" aria-label="Tag terpilih">
        {selected.map((t) => <TagBadge key={t.id} tag={t} onRemove={() => onChange(selectedIds.filter((x) => x !== t.id), newNames)} />)}
        {newNames.map((n) => (
          <TagBadge key={n} tag={{ name: `${n} (baru)`, background_color: DEFAULT_TAG_BG, text_color: DEFAULT_TAG_FG }} onRemove={() => onChange(selectedIds, newNames.filter((x) => x !== n))} />
        ))}
        {selected.length + newNames.length === 0 && <span className="text-xs text-vault-muted">Belum ada tag.</span>}
      </div>
      <div className="flex gap-2">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addNew(); } }}
          placeholder="Cari tag atau ketik nama baru lalu Enter"
          aria-label="Cari atau buat tag"
          maxLength={40}
          className="input"
        />
        <button type="button" onClick={addNew} disabled={!query} className="btn btn-ghost shrink-0" aria-label="Tambah tag"><Plus className="h-4 w-4" /></button>
      </div>
      {suggestions.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {suggestions.map((t) => (
            <button key={t.id} type="button" onClick={() => addExisting(t.id)} className="rounded-full transition hover:opacity-80" aria-label={`Tambah tag ${t.name}`}>
              <TagBadge tag={t} />
            </button>
          ))}
        </div>
      )}
      {query && !exact && <p className="mt-1.5 text-xs text-vault-muted">Enter untuk membuat tag baru “{query}”. Warna dapat diatur di halaman Tags.</p>}
    </div>
  );
}
