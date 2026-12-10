"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { saveLinkAction } from "@/actions/links";
import { IconUploader } from "@/components/IconUploader";
import { Modal } from "@/components/Modal";
import { TagPicker } from "@/components/TagPicker";
import { useToast } from "@/components/ToastNotification";
import { RESOURCE_TYPES, RESOURCE_TYPE_LABELS } from "@/lib/constants";
import type { AdminFormData, CardLink, ResourceType, Visibility } from "@/types/database";

export type FormMode = "create" | "edit" | "duplicate";

export function LinkForm({
  mode, link, data, onClose,
}: { mode: FormMode; link: CardLink | null; data: AdminFormData; onClose: () => void }) {
  const [url, setUrl] = useState(link?.url ?? "");
  const [type, setType] = useState<ResourceType>(link?.resource_type ?? "website");
  const [visibility, setVisibility] = useState<Visibility>(link?.visibility ?? "public");
  const [tagIds, setTagIds] = useState<string[]>(link?.tags.map((t) => t.id) ?? []);
  const [newTags, setNewTags] = useState<string[]>([]);
  const [userIds, setUserIds] = useState<string[]>(link ? data.permMap[link.id] ?? [] : []);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const { toast } = useToast();
  const router = useRouter();

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const fd = new FormData(e.currentTarget);
    start(async () => {
      const res = await saveLinkAction(fd);
      if (!res.ok) { setError(res.error); return; }
      toast(mode === "edit" ? "Resource diperbarui" : "Resource tersimpan");
      router.refresh();
      onClose();
    });
  }

  const toggleUser = (id: string) => setUserIds((l) => (l.includes(id) ? l.filter((x) => x !== id) : [...l, id]));
  const title = mode === "edit" ? "Edit Link" : mode === "duplicate" ? "Duplicate Link" : "Add Link";

  return (
    <Modal open onClose={pending ? () => {} : onClose} title={title} wide>
      <form onSubmit={onSubmit} className="space-y-5">
        {mode === "edit" && link && <input type="hidden" name="id" value={link.id} />}
        {tagIds.map((id) => <input key={id} type="hidden" name="tag_ids" value={id} />)}
        {newTags.map((n) => <input key={n} type="hidden" name="new_tags" value={n} />)}
        {visibility === "private" && userIds.map((id) => <input key={id} type="hidden" name="permission_user_ids" value={id} />)}

        <div>
          <label htmlFor="lf-title" className="label">Title</label>
          <input id="lf-title" name="title" required maxLength={150} defaultValue={link ? (mode === "duplicate" ? `${link.title} (Copy)` : link.title) : ""} className="input" />
        </div>
        <div>
          <label htmlFor="lf-url" className="label">URL</label>
          <input id="lf-url" name="url" type="url" required value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://" className="input" />
        </div>
        <div>
          <label htmlFor="lf-desc" className="label">Description</label>
          <textarea id="lf-desc" name="description" rows={3} maxLength={1000} defaultValue={link?.description ?? ""} className="input resize-y" />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="lf-cat" className="label">Category</label>
            <select id="lf-cat" name="category_id" defaultValue={link?.category_id ?? ""} className="input">
              <option value="">Tanpa kategori</option>
              {data.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="lf-type" className="label">Resource Type</label>
            <select id="lf-type" name="resource_type" value={type} onChange={(e) => setType(e.target.value as ResourceType)} className="input">
              {RESOURCE_TYPES.map((t) => <option key={t} value={t}>{RESOURCE_TYPE_LABELS[t]}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="lf-vis" className="label">Visibility</label>
            <select id="lf-vis" name="visibility" value={visibility} onChange={(e) => setVisibility(e.target.value as Visibility)} className="input">
              <option value="public">Public</option>
              <option value="private">Private</option>
            </select>
          </div>
        </div>

        <TagPicker allTags={data.tags} selectedIds={tagIds} newNames={newTags} onChange={(ids, names) => { setTagIds(ids); setNewTags(names); }} />

        <IconUploader linkUrl={url} resourceType={type} initialType={link?.favicon_type ?? "auto"} initialUrl={link?.favicon_url ?? null} />

        {visibility === "private" && (
          <fieldset className="rounded-xl border border-vault-border p-4">
            <legend className="px-1 text-sm font-medium">Private Access Users</legend>
            <p className="mb-3 text-xs text-vault-muted">Admin selalu dapat melihat resource private. Pilih user yang juga diizinkan.</p>
            {data.users.length === 0 ? (
              <p className="text-sm text-vault-muted">Belum ada user biasa.</p>
            ) : (
              <>
                <div className="mb-2 flex gap-3 text-xs">
                  <button type="button" className="text-vault-muted hover:text-vault-text" onClick={() => setUserIds(data.users.map((u) => u.id))}>Pilih semua</button>
                  <button type="button" className="text-vault-muted hover:text-vault-text" onClick={() => setUserIds([])}>Kosongkan</button>
                </div>
                <div className="grid max-h-40 gap-1 overflow-y-auto sm:grid-cols-2">
                  {data.users.map((u) => (
                    <label key={u.id} className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm hover:bg-vault-raised">
                      <input type="checkbox" checked={userIds.includes(u.id)} onChange={() => toggleUser(u.id)} className="h-4 w-4 accent-[rgb(var(--v-silver))]" />
                      <span className="truncate">{u.username}</span>
                      {!u.is_active && <span className="text-xs text-vault-muted">(nonaktif)</span>}
                    </label>
                  ))}
                </div>
              </>
            )}
          </fieldset>
        )}

        {error && <p role="alert" className="text-sm text-vault-danger">{error}</p>}
        <div className="flex justify-end gap-2 border-t border-vault-border pt-4">
          <button type="button" className="btn btn-ghost" onClick={onClose} disabled={pending}>Batal</button>
          <button type="submit" className="btn btn-primary" disabled={pending}>
            {pending && <Loader2 className="h-4 w-4 animate-spin" />} Simpan
          </button>
        </div>
      </form>
    </Modal>
  );
}
