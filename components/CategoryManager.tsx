"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { deleteCategoryAction, saveCategoryAction } from "@/actions/taxonomy";
import { ConfirmationDialog } from "@/components/ConfirmationDialog";
import { Modal } from "@/components/Modal";
import { useToast } from "@/components/ToastNotification";
import { CATEGORY_ICONS, CategoryIcon } from "@/lib/icons";
import type { Category } from "@/types/database";

export function CategoryManager({ categories, counts }: { categories: Category[]; counts: Record<string, number> }) {
  const [edit, setEdit] = useState<Category | "new" | null>(null);
  const [del, setDel] = useState<Category | null>(null);
  const [icon, setIcon] = useState("folder");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const { toast } = useToast();
  const router = useRouter();

  const open = (c: Category | "new") => { setEdit(c); setIcon(c === "new" ? "folder" : c.icon ?? "folder"); setError(""); };

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    start(async () => {
      const res = await saveCategoryAction(fd);
      if (!res.ok) { setError(res.error); return; }
      toast("Kategori disimpan"); setEdit(null); router.refresh();
    });
  }
  function onDelete() {
    if (!del) return;
    start(async () => {
      const res = await deleteCategoryAction(del.id);
      if (!res.ok) { toast(res.error, "error"); return; }
      toast("Kategori dihapus"); setDel(null); router.refresh();
    });
  }

  return (
    <>
      <div className="mb-4 flex justify-end"><button type="button" className="btn btn-primary" onClick={() => open("new")}><Plus className="h-4 w-4" /> Tambah kategori</button></div>
      {categories.length === 0 ? <div className="panel px-6 py-14 text-center text-sm text-vault-muted">Belum ada kategori.</div> : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {categories.map((c) => (
            <li key={c.id} className="panel flex items-start gap-3 p-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-vault-border bg-vault-raised"><CategoryIcon name={c.icon} className="h-5 w-5" /></span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{c.name}</p>
                <p className="line-clamp-2 text-xs text-vault-muted">{c.description || "Tanpa deskripsi"}</p>
                <p className="mt-1 text-xs text-vault-muted">{counts[c.id] ?? 0} resource</p>
              </div>
              <div className="flex gap-1">
                <button type="button" aria-label={`Edit ${c.name}`} className="rounded-lg p-2 text-vault-muted hover:bg-vault-raised hover:text-vault-text" onClick={() => open(c)}><Pencil className="h-4 w-4" /></button>
                <button type="button" aria-label={`Hapus ${c.name}`} className="rounded-lg p-2 text-vault-danger hover:bg-vault-raised" onClick={() => setDel(c)}><Trash2 className="h-4 w-4" /></button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {edit && (
        <Modal open onClose={() => setEdit(null)} title={edit === "new" ? "Tambah kategori" : "Edit kategori"}>
          <form onSubmit={onSubmit} className="space-y-4">
            {edit !== "new" && <input type="hidden" name="id" value={edit.id} />}
            <input type="hidden" name="icon" value={icon} />
            <div><label htmlFor="c-name" className="label">Nama</label><input id="c-name" name="name" required maxLength={60} defaultValue={edit === "new" ? "" : edit.name} className="input" /></div>
            <div><label htmlFor="c-desc" className="label">Deskripsi</label><textarea id="c-desc" name="description" rows={2} maxLength={300} defaultValue={edit === "new" ? "" : edit.description ?? ""} className="input" /></div>
            <div>
              <span className="label">Ikon</span>
              <div className="grid grid-cols-6 gap-2 sm:grid-cols-8" role="radiogroup" aria-label="Ikon kategori">
                {Object.keys(CATEGORY_ICONS).map((k) => (
                  <button key={k} type="button" role="radio" aria-checked={icon === k} aria-label={k} onClick={() => setIcon(k)}
                    className={`flex h-10 items-center justify-center rounded-xl border transition ${icon === k ? "border-vault-silver bg-vault-silver text-vault-on-silver" : "border-vault-border text-vault-muted hover:text-vault-text"}`}>
                    <CategoryIcon name={k} className="h-4 w-4" />
                  </button>
                ))}
              </div>
            </div>
            {error && <p role="alert" className="text-sm text-vault-danger">{error}</p>}
            <div className="flex justify-end gap-2">
              <button type="button" className="btn btn-ghost" onClick={() => setEdit(null)} disabled={pending}>Batal</button>
              <button type="submit" className="btn btn-primary" disabled={pending}>{pending && <Loader2 className="h-4 w-4 animate-spin" />} Simpan</button>
            </div>
          </form>
        </Modal>
      )}
      <ConfirmationDialog open={!!del} title="Hapus kategori?" message={<>Kategori <strong className="text-vault-text">{del?.name}</strong> dihapus. Resource di dalamnya menjadi tanpa kategori.</>} pending={pending} onConfirm={onDelete} onCancel={() => setDel(null)} />
    </>
  );
}
