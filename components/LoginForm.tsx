"use client";

import { useActionState, useState } from "react";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { loginAction } from "@/actions/auth";

export function LoginForm({ initialError }: { initialError?: string }) {
  const [state, action, pending] = useActionState(loginAction, undefined);
  const [show, setShow] = useState(false);
  const error = state?.error ?? initialError;

  return (
    <form action={action} className="space-y-4" noValidate>
      <div>
        <label htmlFor="username" className="label">Username</label>
        <input id="username" name="username" autoComplete="username" autoCapitalize="none" required className="input" />
      </div>
      <div>
        <label htmlFor="password" className="label">Password</label>
        <div className="relative">
          <input id="password" name="password" type={show ? "text" : "password"} autoComplete="current-password" required className="input pr-11" />
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            aria-label={show ? "Sembunyikan password" : "Tampilkan password"}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-vault-muted hover:text-vault-text"
          >
            {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
      </div>
      {error && <p role="alert" className="text-sm text-vault-danger">{error}</p>}
      <button type="submit" disabled={pending} className="btn btn-primary w-full py-2.5">
        {pending && <Loader2 className="h-4 w-4 animate-spin" />} Masuk
      </button>
    </form>
  );
}
