"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, Loader2, Lock, Pencil, Plus, Trash2 } from "lucide-react";
import { createUserAction, deleteUserAction, resetPasswordAction, updateUserAction } from "@/actions/users";
import { ConfirmationDialog } from "@/components/ConfirmationDialog";
import { Modal } from "@/components/Modal";
import { useToast } from "@/components/ToastNotification";
import type { ActionResult } from "@/types/database";

export interface UserRow {
  id: string; username: string; email: string | null; role: "admin" | "user";
  is_active: boolean; created_at: string; access: { id: string; title: string }[];
}
type ModalState =
  | { type: "create" } | { type: "edit"; u: UserRow } | { type: "reset"; u: UserRow }
  | { type: "access"; u: UserRow } | { type: "delete"; u: UserRow } | null;

export function UserManagement({ users, currentUserId }: { users: UserRow[]; currentUserId: string }) {
  const [modal, setModal] = useState<ModalState>(null);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const { toast } = useToast();
  const router = useRouter();
  const close = () => { setModal(null); setError(""); };

  function run(fn: () => Promise<ActionResult>, okMsg: string) {
    setError("");
    start(async () => {
      const res = await fn();
      if (!res.ok) { setError(res.error); toast(res.error, "error"); return; }
      toast(okMsg); close(); router.refresh();
    });
  }
  const submit = (action: (fd: FormData) => Promise<ActionResult>, msg: string) => (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    run(() => action(fd), msg);
  };

  const submitBtn = (label: string) => (
    <div className="flex justify-end gap-2 pt-2">
      <button type="button" className="btn btn-ghost" onClick={close} disabled={pending}>Batal</button>
      <button type="submit" className="btn btn-primary" disabled={pending}>{pending && <Loader2 className="h-4 w-4 animate-spin" />} {label}</button>
    </div>
  );
  const err = error && <p role="alert" className="text-sm text-vault-danger">{error}</p>;

  return (
    <>
      <div className="mb-4 flex justify-end">
        <button type="button" className="btn btn-primary" onClick={() => setModal({ type: "create" })}><Plus className="h-4 w-4" /> Tambah user</button>
      </div>

      <div className="panel overflow-x-auto">
        <table className="w-full min-w-[46rem] text-left text-sm">
          <thead className="border-b border-vault-border text-xs uppercase tracking-wide text-vault-muted">
            <tr>{["Username", "Email", "Role", "Status", "Terdaftar", "Akses private", ""].map((h) => <th key={h} scope="col" className="px-4 py-3 font-medium">{h}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-vault-border">
            {users.map((u) => (
              <tr key={u.id}>
                <td className="px-4 py-3 font-medium">{u.username}{u.id === currentUserId && <span className="ml-2 text-xs text-vault-muted">(Anda)</span>}</td>
                <td className="px-4 py-3 text-vault-muted">{u.email}</td>
                <td className="px-4 py-3 capitalize">{u.role}</td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-2.5 py-0.5 text-xs ${u.is_active ? "bg-green-500/15 text-green-500" : "bg-red-500/15 text-vault-danger"}`}>{u.is_active ? "Aktif" : "Nonaktif"}</span>
                </td>
                <td className="px-4 py-3 text-vault-muted">{new Date(u.created_at).toLocaleDateString("id-ID")}</td>
                <td className="px-4 py-3">
                  {u.role === "admin" ? <span className="text-vault-muted">Semua</span> : (
                    <button type="button" onClick={() => setModal({ type: "access", u })} className="inline-flex items-center gap-1.5 text-vault-muted hover:text-vault-text">
                      <Lock className="h-3.5 w-3.5" /> {u.access.length} resource
                    </button>
                  )}
                </td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-1">
                    <button type="button" className="rounded-lg p-2 text-vault-muted hover:bg-vault-raised hover:text-vault-text" aria-label={`Edit ${u.username}`} onClick={() => setModal({ type: "edit", u })}><Pencil className="h-4 w-4" /></button>
                    <button type="button" className="rounded-lg p-2 text-vault-muted hover:bg-vault-raised hover:text-vault-text" aria-label={`Reset password ${u.username}`} onClick={() => setModal({ type: "reset", u })}><KeyRound className="h-4 w-4" /></button>
                    <button type="button" disabled={u.id === currentUserId} className="rounded-lg p-2 text-vault-danger hover:bg-vault-raised disabled:opacity-30" aria-label={`Hapus ${u.username}`} onClick={() => setModal({ type: "delete", u })}><Trash2 className="h-4 w-4" /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={modal?.type === "create"} onClose={close} title="Tambah user">
        <form onSubmit={submit(createUserAction, "User dibuat")} className="space-y-4">
          <div><label htmlFor="u-name" className="label">Username</label><input id="u-name" name="username" required autoComplete="off" className="input" /></div>
          <div><label htmlFor="u-mail" className="label">Email <span className="text-vault-muted">(opsional)</span></label><input id="u-mail" name="email" type="email" autoComplete="off" className="input" /></div>
          <div><label htmlFor="u-pw" className="label">Password awal</label><input id="u-pw" name="password" type="password" minLength={8} required autoComplete="new-password" className="input" /></div>
          <div><label htmlFor="u-role" className="label">Role</label>
            <select id="u-role" name="role" defaultValue="user" className="input"><option value="user">User</option><option value="admin">Admin</option></select></div>
          <p className="text-xs text-vault-muted">User wajib mengganti password saat login pertama.</p>
          {err}{submitBtn("Buat user")}
        </form>
      </Modal>

      {modal?.type === "edit" && (
        <Modal open onClose={close} title={`Edit ${modal.u.username}`}>
          <form onSubmit={submit(updateUserAction, "User diperbarui")} className="space-y-4">
            <input type="hidden" name="id" value={modal.u.id} />
            <div><label htmlFor="e-name" className="label">Username</label><input id="e-name" name="username" required defaultValue={modal.u.username} className="input" /></div>
            <div><label htmlFor="e-mail" className="label">Email</label><input id="e-mail" name="email" type="email" defaultValue={modal.u.email ?? ""} className="input" /></div>
            <div className="grid grid-cols-2 gap-4">
              <div><label htmlFor="e-role" className="label">Role</label>
                <select id="e-role" name="role" defaultValue={modal.u.role} disabled={modal.u.id === currentUserId} className="input"><option value="user">User</option><option value="admin">Admin</option></select>
                {modal.u.id === currentUserId && <input type="hidden" name="role" value={modal.u.role} />}</div>
              <div><label htmlFor="e-act" className="label">Status</label>
                <select id="e-act" name="is_active" defaultValue={String(modal.u.is_active)} disabled={modal.u.id === currentUserId} className="input"><option value="true">Aktif</option><option value="false">Nonaktif</option></select>
                {modal.u.id === currentUserId && <input type="hidden" name="is_active" value="true" />}</div>
            </div>
            {err}{submitBtn("Simpan")}
          </form>
        </Modal>
      )}

      {modal?.type === "reset" && (
        <Modal open onClose={close} title={`Reset password ${modal.u.username}`}>
          <form onSubmit={submit(resetPasswordAction, "Password direset")} className="space-y-4">
            <input type="hidden" name="id" value={modal.u.id} />
            <div><label htmlFor="r-pw" className="label">Password baru</label><input id="r-pw" name="password" type="password" minLength={8} required autoComplete="new-password" className="input" /></div>
            <p className="text-xs text-vault-muted">User akan diminta menggantinya setelah login.</p>
            {err}{submitBtn("Reset password")}
          </form>
        </Modal>
      )}

      {modal?.type === "access" && (
        <Modal open onClose={close} title={`Akses private · ${modal.u.username}`}>
          {modal.u.access.length === 0 ? <p className="text-sm text-vault-muted">Belum ada akses private. Atur di menu Private Access.</p> : (
            <ul className="divide-y divide-vault-border text-sm">{modal.u.access.map((a) => <li key={a.id} className="py-2">{a.title}</li>)}</ul>
          )}
        </Modal>
      )}

      <ConfirmationDialog
        open={modal?.type === "delete"}
        title="Hapus user?"
        message={<>Akun <strong className="text-vault-text">{modal?.type === "delete" ? modal.u.username : ""}</strong> beserta simpanan dan izin aksesnya akan dihapus permanen.</>}
        pending={pending}
        onCancel={close}
        onConfirm={() => modal?.type === "delete" && run(() => deleteUserAction(modal.u.id), "User dihapus")}
      />
    </>
  );
}
