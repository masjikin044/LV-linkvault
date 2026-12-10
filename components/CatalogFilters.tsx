"use client";

import { useCallback, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { X } from "lucide-react";
import { SearchBar } from "@/components/SearchBar";
import { CategoryFilter } from "@/components/CategoryFilter";
import { TagFilter } from "@/components/TagFilter";
import { TagBadge } from "@/components/TagBadge";
import { RESOURCE_TYPES, RESOURCE_TYPE_LABELS } from "@/lib/constants";
import type { Category, Tag } from "@/types/database";

export function CatalogFilters({ categories, tags }: { categories: Category[]; tags: Tag[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const [pending, start] = useTransition();

  const push = useCallback(
    (patch: Record<string, string | string[]>) => {
      const next = new URLSearchParams(sp.toString());
      for (const [k, v] of Object.entries(patch)) {
        next.delete(k);
        (Array.isArray(v) ? v : [v]).filter(Boolean).forEach((x) => next.append(k, x));
      }
      const qs = next.toString();
      start(() => router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false }));
    },
    [sp, pathname, router],
  );

  const q = sp.get("q") ?? "";
  const category = sp.get("category") ?? "";
  const selectedTags = sp.getAll("tag");
  const type = sp.get("type") ?? "";
  const vis = sp.get("vis") ?? "";
  const sort = sp.get("sort") ?? "newest";
  const active = !!(q || category || selectedTags.length || type || vis);
  const onSearch = useCallback((v: string) => push({ q: v }), [push]);

  return (
    <section aria-label="Filter resource" className={`mb-6 space-y-3 transition-opacity ${pending ? "opacity-70" : ""}`}>
      <div className="flex flex-wrap items-center gap-2">
        <SearchBar value={q} onChange={onSearch} />
        <TagFilter tags={tags} selected={selectedTags} onChange={(ids) => push({ tag: ids })} />
        <select aria-label="Tipe resource" value={type} onChange={(e) => push({ type: e.target.value })} className="input w-auto">
          <option value="">Semua tipe</option>
          {RESOURCE_TYPES.map((t) => <option key={t} value={t}>{RESOURCE_TYPE_LABELS[t]}</option>)}
        </select>
        <select aria-label="Visibilitas" value={vis} onChange={(e) => push({ vis: e.target.value })} className="input w-auto">
          <option value="">Public & Private</option>
          <option value="public">Public</option>
          <option value="private">Private</option>
        </select>
        <select aria-label="Urutkan" value={sort} onChange={(e) => push({ sort: e.target.value === "newest" ? "" : e.target.value })} className="input w-auto">
          <option value="newest">Terbaru</option>
          <option value="az">A–Z</option>
        </select>
      </div>
      {categories.length > 0 && <CategoryFilter categories={categories} value={category} onChange={(id) => push({ category: id })} />}
      {(selectedTags.length > 0 || active) && (
        <div className="flex flex-wrap items-center gap-2">
          {selectedTags.map((id) => {
            const t = tags.find((x) => x.id === id);
            return t ? <TagBadge key={id} tag={t} onRemove={() => push({ tag: selectedTags.filter((x) => x !== id) })} /> : null;
          })}
          {active && (
            <button type="button" onClick={() => start(() => router.replace(pathname, { scroll: false }))} className="inline-flex items-center gap-1 text-xs text-vault-muted hover:text-vault-text">
              <X className="h-3 w-3" /> Reset filter
            </button>
          )}
        </div>
      )}
    </section>
  );
}
