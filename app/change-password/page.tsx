import { requireUser } from "@/lib/auth/guards";
import { getSettings } from "@/lib/settings";
import { Logo } from "@/components/Logo";
import { PasswordForm } from "@/components/PasswordForm";

export const metadata = { title: "Ganti password" };

export default async function ChangePasswordPage() {
  const profile = await requireUser();
  const s = await getSettings();
  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex flex-col items-center gap-3">
          <Logo src={s.logo_url} className="h-12" />
          <h1 className="text-lg font-semibold">Ganti password</h1>
        </div>
        <div className="panel p-6">
          <PasswordForm forced={profile.must_change_password} />
        </div>
      </div>
    </main>
  );
}
