"use client";

import { CategoryIcon } from "@/lib/icons";
import type { Category } from "@/types/database";

export function CategoryFilter({
  categories, value, onChange,
}: { categories: Category[]; value: string; onChange: (id: string) => void }) {
  const chip = (active: boolean) =>
    `inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm transition ${
      active ? "border-vault-silver bg-vault-silver text-vault-on-silver" : "border-vault-border bg-vault-card text-vault-muted hover:text-vault-text"
    }`;
  return (
    <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1" role="group" aria-label="Filter kategori">
      <button type="button" className={chip(!value)} aria-pressed={!value} onClick={() => onChange("")}>Semua</button>
      {categories.map((c) => (
        <button key={c.id} type="button" className={chip(value === c.id)} aria-pressed={value === c.id} onClick={() => onChange(value === c.id ? "" : c.id)}>
          <CategoryIcon name={c.icon} className="h-3.5 w-3.5" /> {c.name}
        </button>
      ))}
    </div>
  );
}
