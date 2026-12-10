"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { saveSettingsAction } from "@/actions/settings";
import { Logo } from "@/components/Logo";
import { useToast } from "@/components/ToastNotification";
import type { SiteSettings } from "@/lib/settings";

export function SettingsForm({ settings }: { settings: SiteSettings }) {
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const { toast } = useToast();
  const router = useRouter();

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const fd = new FormData(e.currentTarget);
    start(async () => {
      const res = await saveSettingsAction(fd);
      if (!res.ok) { setError(res.error); return; }
      toast("Pengaturan disimpan"); router.refresh();
    });
  }

  return (
    <form onSubmit={onSubmit} className="panel max-w-2xl space-y-5 p-6">
      <div><label htmlFor="s-name" className="label">Website name</label><input id="s-name" name="site_name" required maxLength={60} defaultValue={settings.site_name} className="input" /></div>
      <div><label htmlFor="s-desc" className="label">Description</label><textarea id="s-desc" name="description" rows={2} maxLength={200} defaultValue={settings.description ?? ""} className="input" /></div>
      <div><label htmlFor="s-foot" className="label">Footer</label><input id="s-foot" name="footer" maxLength={200} defaultValue={settings.footer ?? ""} className="input" /></div>
      <div><label htmlFor="s-theme" className="label">Tema</label>
        <select id="s-theme" name="theme" defaultValue={settings.theme} className="input"><option value="dark">Dark (utama)</option><option value="light">Light</option></select></div>

      <div className="grid gap-5 sm:grid-cols-2">
        <fieldset className="rounded-xl border border-vault-border p-4">
          <legend className="px-1 text-sm font-medium">Logo</legend>
          <div className="mb-3 flex h-14 items-center"><Logo src={settings.logo_url} className="h-12" /></div>
          <input type="file" name="logo" accept=".png,.jpg,.jpeg,.webp,.svg" aria-label="Unggah logo" className="block w-full text-xs text-vault-muted file:mr-3 file:rounded-lg file:border-0 file:bg-vault-raised file:px-3 file:py-2 file:text-vault-text" />
          {settings.logo_url && <label className="mt-3 flex items-center gap-2 text-xs text-vault-muted"><input type="checkbox" name="remove_logo" className="accent-[rgb(var(--v-silver))]" /> Kembali ke logo bawaan</label>}
        </fieldset>
        <fieldset className="rounded-xl border border-vault-border p-4">
          <legend className="px-1 text-sm font-medium">Website favicon</legend>
          <div className="mb-3 flex h-14 items-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={settings.favicon_url ?? "/icon.png"} alt="" className="h-10 w-10 rounded-lg object-contain" />
          </div>
          <input type="file" name="favicon" accept=".png,.ico,.svg,.webp" aria-label="Unggah favicon" className="block w-full text-xs text-vault-muted file:mr-3 file:rounded-lg file:border-0 file:bg-vault-raised file:px-3 file:py-2 file:text-vault-text" />
          {settings.favicon_url && <label className="mt-3 flex items-center gap-2 text-xs text-vault-muted"><input type="checkbox" name="remove_favicon" className="accent-[rgb(var(--v-silver))]" /> Kembali ke favicon bawaan</label>}
        </fieldset>
      </div>
      <p className="text-xs text-vault-muted">PNG, JPG, WEBP, SVG (tanpa script), ICO · maks 512 KB.</p>
      {error && <p role="alert" className="text-sm text-vault-danger">{error}</p>}
      <div className="flex justify-end"><button type="submit" className="btn btn-primary" disabled={pending}>{pending && <Loader2 className="h-4 w-4 animate-spin" />} Simpan pengaturan</button></div>
    </form>
  );
}
