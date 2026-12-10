"use client";

import { useActionState } from "react";
import { Loader2 } from "lucide-react";
import { changePasswordAction } from "@/actions/auth";

export function PasswordForm({ forced = false }: { forced?: boolean }) {
  const [state, action, pending] = useActionState(changePasswordAction, undefined);

  return (
    <form action={action} className="space-y-4">
      {forced && (
        <p className="rounded-xl border border-vault-border bg-vault-raised p-3 text-sm text-vault-muted">
          Akun Anda memakai password sementara. Buat password baru untuk melanjutkan.
        </p>
      )}
      {[
        ["current", "Password saat ini", "current-password"],
        ["next", "Password baru (min. 8 karakter)", "new-password"],
        ["confirm", "Ulangi password baru", "new-password"],
      ].map(([name, label, ac]) => (
        <div key={name}>
          <label htmlFor={name} className="label">{label}</label>
          <input id={name} name={name} type="password" required autoComplete={ac} className="input" />
        </div>
      ))}
      {state?.error && <p role="alert" className="text-sm text-vault-danger">{state.error}</p>}
      {state?.ok && <p role="status" className="text-sm text-green-500">Password berhasil diubah.</p>}
      <button type="submit" disabled={pending} className="btn btn-primary w-full">
        {pending && <Loader2 className="h-4 w-4 animate-spin" />} Simpan password
      </button>
    </form>
  );
}
