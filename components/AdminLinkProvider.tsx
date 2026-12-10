"use client";

import { createContext, useCallback, useContext, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { deleteLinkAction } from "@/actions/links";
import { ConfirmationDialog } from "@/components/ConfirmationDialog";
import { LinkForm, type FormMode } from "@/components/LinkForm";
import { useToast } from "@/components/ToastNotification";
import type { AdminFormData, CardLink } from "@/types/database";

interface AdminApi {
  openCreate: () => void;
  openEdit: (l: CardLink) => void;
  openDuplicate: (l: CardLink) => void;
  confirmDelete: (l: CardLink) => void;
}
const Ctx = createContext<AdminApi | null>(null);

/** null untuk user biasa: kartu tidak merender kontrol pengelolaan. (Pengecekan sebenarnya tetap di server.) */
export const useLinkAdmin = () => useContext(Ctx);

export function AdminLinkProvider({ data, children }: { data: AdminFormData; children: React.ReactNode }) {
  const [form, setForm] = useState<{ mode: FormMode; link: CardLink | null } | null>(null);
  const [del, setDel] = useState<CardLink | null>(null);
  const [pending, start] = useTransition();
  const { toast } = useToast();
  const router = useRouter();

  const close = useCallback(() => setForm(null), []);
  const api = useMemo<AdminApi>(
    () => ({
      openCreate: () => setForm({ mode: "create", link: null }),
      openEdit: (link) => setForm({ mode: "edit", link }),
      openDuplicate: (link) => setForm({ mode: "duplicate", link }),
      confirmDelete: (link) => setDel(link),
    }),
    [],
  );

  function onDelete() {
    if (!del) return;
    start(async () => {
      const res = await deleteLinkAction(del.id);
      if (res.ok) { toast("Resource dihapus"); setDel(null); router.refresh(); }
      else toast(res.error, "error");
    });
  }

  return (
    <Ctx.Provider value={api}>
      {children}
      {form && <LinkForm key={`${form.mode}-${form.link?.id ?? "new"}`} mode={form.mode} link={form.link} data={data} onClose={close} />}
      <ConfirmationDialog
        open={!!del}
        title="Hapus resource?"
        message={<>Resource <strong className="text-vault-text">{del?.title}</strong> akan dihapus permanen beserta simpanan dan izin aksesnya.</>}
        pending={pending}
        onConfirm={onDelete}
        onCancel={() => setDel(null)}
      />
    </Ctx.Provider>
  );
}

export function AddLinkButton() {
  const api = useLinkAdmin();
  if (!api) return null;
  return <button type="button" className="btn btn-primary" onClick={api.openCreate}><Plus className="h-4 w-4" /> Add Link</button>;
}
