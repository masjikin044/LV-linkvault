import { requireUser } from "@/lib/auth/guards";
import { PageHeader } from "@/components/PageHeader";
import { PasswordForm } from "@/components/PasswordForm";

export const metadata = { title: "Profile" };

export default async function ProfilePage() {
  const p = await requireUser();
  const rows: [string, string][] = [
    ["Username", p.username],
    ["Role", p.role],
    ["Bergabung", new Date(p.created_at).toLocaleDateString("id-ID", { dateStyle: "long" })],
  ];
  return (
    <div className="max-w-2xl">
      <PageHeader title="Profile" />
      <section className="panel mb-6 divide-y divide-vault-border">
        {rows.map(([k, v]) => (
          <div key={k} className="flex items-center justify-between px-5 py-3.5 text-sm">
            <span className="text-vault-muted">{k}</span>
            <span className="font-medium capitalize">{v}</span>
          </div>
        ))}
      </section>
      <section className="panel p-5">
        <h2 className="mb-4 font-semibold">Ubah password</h2>
        <PasswordForm />
      </section>
    </div>
  );
}
