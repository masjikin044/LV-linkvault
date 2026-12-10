"use client";

import { Loader2 } from "lucide-react";
import { Modal } from "@/components/Modal";

export function ConfirmationDialog({
  open, title, message, confirmLabel = "Hapus", danger = true, pending = false, onConfirm, onCancel,
}: {
  open: boolean; title: string; message: React.ReactNode; confirmLabel?: string;
  danger?: boolean; pending?: boolean; onConfirm: () => void; onCancel: () => void;
}) {
  return (
    <Modal open={open} onClose={pending ? () => {} : onCancel} title={title}>
      <p className="text-sm text-vault-muted">{message}</p>
      <div className="mt-5 flex justify-end gap-2">
        <button type="button" className="btn btn-ghost" onClick={onCancel} disabled={pending}>Batal</button>
        <button type="button" className={`btn ${danger ? "btn-danger" : "btn-primary"}`} onClick={onConfirm} disabled={pending}>
          {pending && <Loader2 className="h-4 w-4 animate-spin" />} {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
