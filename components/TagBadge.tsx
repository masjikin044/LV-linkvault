"use client";

import { useState } from "react";
import type { Tag } from "@/types/database";

type Colors = Pick<Tag, "name" | "background_color" | "text_color">;

export function TagBadge({ tag, onRemove }: { tag: Colors; onRemove?: () => void }) {
  return (
    <span
      style={{ backgroundColor: tag.background_color, color: tag.text_color }}
      className="inline-flex max-w-full items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium"
    >
      <span className="truncate">{tag.name}</span>
      {onRemove && (
        <button type="button" onClick={onRemove} aria-label={`Hapus tag ${tag.name}`} className="-mr-1 rounded-full px-1 leading-none opacity-70 hover:opacity-100">
          ×
        </button>
      )}
    </span>
  );
}

/** Menampilkan maksimal `max` tag, sisanya lewat tombol +N. */
export function TagList({ tags, max = 3 }: { tags: Tag[]; max?: number }) {
  const [open, setOpen] = useState(false);
  const rest = tags.slice(max);
  return (
    <div className="relative flex min-h-[1.75rem] flex-wrap items-center gap-1.5">
      {tags.slice(0, max).map((t) => <TagBadge key={t.id} tag={t} />)}
      {rest.length > 0 && (
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-label={`${open ? "Sembunyikan" : "Lihat"} ${rest.length} tag lainnya`}
          className="rounded-full border border-vault-border px-2 py-0.5 text-xs text-vault-muted transition hover:text-vault-text"
        >
          +{rest.length}
        </button>
      )}
      {open && (
        <div className="absolute bottom-full left-0 z-20 mb-2 flex max-w-full flex-wrap gap-1.5 rounded-xl border border-vault-border bg-vault-panel p-2.5 shadow-xl">
          {rest.map((t) => <TagBadge key={t.id} tag={t} />)}
        </div>
      )}
    </div>
  );
}
