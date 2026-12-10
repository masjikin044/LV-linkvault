"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { deleteTagAction, saveTagAction } from "@/actions/taxonomy";
import { ColorField } from "@/components/ColorField";
import { ConfirmationDialog } from "@/components/ConfirmationDialog";
import { Modal } from "@/components/Modal";
import { TagBadge } from "@/components/TagBadge";
import { useToast } from "@/components/ToastNotification";
import { DEFAULT_TAG_BG, DEFAULT_TAG_FG, TAG_PRESETS } from "@/lib/constants";
import type { Tag } from "@/types/database";

export function TagManager({ tags, usage }: { tags: Tag[]; usage: Record<string, number> }) {
  const [edit, setEdit] = useState<Tag | "new" | null>(null);
  const [del, setDel] = useState<Tag | null>(null);
  const [name, setName] = useState("");
  const [bg, setBg] = useState(DEFAULT_TAG_BG);
  const [fg, setFg] = useState(DEFAULT_TAG_FG);
  const [q, setQ] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const { toast } = useToast();
  const router = useRouter();

  function open(t: Tag | "new") {
    setEdit(t); setError("");
    setName(t === "new" ? "" : t.name);
    setBg(t === "new" ? DEFAULT_TAG_BG : t.background_color);
    setFg(t === "new" ? DEFAULT_TAG_FG : t.text_color);
  }
  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    start(async () => {
      const res = await saveTagAction(fd);
      if (!res.ok) { setError(res.error); return; }
      toast("Tag disimpan"); setEdit(null); router.refresh();
    });
  }
  function onDelete() {
    if (!del) return;
    start(async () => {
      const res = await deleteTagAction(del.id);
      if (!res.ok) { toast(res.error, "error"); return; }
      toast("Tag dihapus"); setDel(null); router.refresh();
    });
  }
  const list = tags.filter((t) => t.name.toLowerCase().includes(q.toLowerCase()));

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-vault-muted" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari tag…" aria-label="Cari tag" className="input pl-10" />
        </div>
        <button type="button" className="btn btn-primary" onClick={() => open("new")}><Plus className="h-4 w-4" /> Tambah tag</button>
      </div>

      {list.length === 0 ? <div className="panel px-6 py-14 text-center text-sm text-vault-muted">{tags.length ? "Tag tidak ditemukan." : "Belum ada tag."}</div> : (
        <ul className="panel divide-y divide-vault-border">
          {list.map((t) => (
            <li key={t.id} className="flex items-center gap-4 px-5 py-3">
              <div className="min-w-0 flex-1"><TagBadge tag={t} /></div>
              <span className="hidden font-mono text-xs text-vault-muted sm:block">{t.background_color} / {t.text_color}</span>
              <span className="w-24 text-right text-xs text-vault-muted">{usage[t.id] ?? 0} resource</span>
              <div className="flex gap-1">
                <button type="button" aria-label={`Edit ${t.name}`} className="rounded-lg p-2 text-vault-muted hover:bg-vault-raised hover:text-vault-text" onClick={() => open(t)}><Pencil className="h-4 w-4" /></button>
                <button type="button" aria-label={`Hapus ${t.name}`} className="rounded-lg p-2 text-vault-danger hover:bg-vault-raised" onClick={() => setDel(t)}><Trash2 className="h-4 w-4" /></button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {edit && (
        <Modal open onClose={() => setEdit(null)} title={edit === "new" ? "Tambah tag" : "Edit tag"}>
          <form onSubmit={onSubmit} className="space-y-4">
            {edit !== "new" && <input type="hidden" name="id" value={edit.id} />}
            <input type="hidden" name="background_color" value={bg} />
            <input type="hidden" name="text_color" value={fg} />
            <div><label htmlFor="t-name" className="label">Nama tag</label><input id="t-name" name="name" required maxLength={40} value={name} onChange={(e) => setName(e.target.value)} className="input" /></div>
            <div className="grid gap-4 sm:grid-cols-2">
              <ColorField label="Warna background" value={bg} onChange={setBg} />
              <ColorField label="Warna teks" value={fg} onChange={setFg} />
            </div>
            <div>
              <span className="label">Preset</span>
              <div className="flex flex-wrap gap-2">
                {TAG_PRESETS.map((p) => (
                  <button key={p.bg} type="button" onClick={() => { setBg(p.bg); setFg(p.fg); }} aria-label={`Preset ${p.bg}`} className="rounded-full ring-offset-2 ring-offset-vault-panel transition hover:ring-2 hover:ring-vault-silver">
                    <TagBadge tag={{ name: "Aa", background_color: p.bg, text_color: p.fg }} />
                  </button>
                ))}
              </div>
            </div>
            <div className="rounded-xl border border-vault-border p-4"><span className="mb-2 block text-xs text-vault-muted">Preview</span><TagBadge tag={{ name: name || "Nama tag", background_color: bg, text_color: fg }} /></div>
            {error && <p role="alert" className="text-sm text-vault-danger">{error}</p>}
            <div className="flex justify-end gap-2">
              <button type="button" className="btn btn-ghost" onClick={() => setEdit(null)} disabled={pending}>Batal</button>
              <button type="submit" className="btn btn-primary" disabled={pending}>{pending && <Loader2 className="h-4 w-4 animate-spin" />} Simpan</button>
            </div>
          </form>
        </Modal>
      )}
      <ConfirmationDialog open={!!del} title="Hapus tag?" message={<>Tag <strong className="text-vault-text">{del?.name}</strong> akan dilepas dari {del ? usage[del.id] ?? 0 : 0} resource.</>} pending={pending} onConfirm={onDelete} onCancel={() => setDel(null)} />
    </>
  );
}
