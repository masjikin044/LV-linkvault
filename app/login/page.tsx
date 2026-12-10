import { redirect } from "next/navigation";
import { getAuthState, homeFor } from "@/lib/auth/guards";
import { getSettings } from "@/lib/settings";
import { Logo } from "@/components/Logo";
import { LoginForm } from "@/components/LoginForm";

export const metadata = { title: "Masuk" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const state = await getAuthState();
  if (state.status === "ok") redirect(homeFor(state.profile.role));
  const sp = await searchParams;
  const s = await getSettings();

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden px-4">
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_50%_at_50%_0%,rgb(var(--v-silver)/0.10),transparent)]" />
      <div className="relative w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center gap-3 text-center">
          <Logo src={s.logo_url} className="h-14" />
          <h1 className="text-xl font-semibold">{s.site_name}</h1>
          <p className="text-sm text-vault-muted">{s.description}</p>
        </div>
        <div className="panel p-6 shadow-card">
          <LoginForm initialError={sp.error === "inactive" ? "Akun Anda dinonaktifkan. Hubungi admin." : undefined} />
        </div>
        <p className="mt-6 text-center text-xs text-vault-muted">{s.footer}</p>
      </div>
    </main>
  );
}
