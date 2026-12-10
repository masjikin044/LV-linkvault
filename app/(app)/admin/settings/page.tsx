import { requireAdmin } from "@/lib/auth/guards";
import { getSettings } from "@/lib/settings";
import { PageHeader } from "@/components/PageHeader";
import { SettingsForm } from "@/components/SettingsForm";

export const metadata = { title: "Website Settings" };

export default async function SettingsPage() {
  await requireAdmin();
  return (
    <div>
      <PageHeader title="Website Settings" description="Nama, logo, favicon, footer, dan tema berlaku untuk seluruh halaman." />
      <SettingsForm settings={await getSettings()} />
    </div>
  );
}
