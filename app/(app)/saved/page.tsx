import { requireUser } from "@/lib/auth/guards";
import { CatalogView } from "@/components/CatalogView";
import { PageHeader } from "@/components/PageHeader";

export const metadata = { title: "Saved Resources" };

export default async function SavedPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const profile = await requireUser();
  return (
    <div>
      <PageHeader title="Saved Resources" description="Daftar simpanan pribadi Anda. Hanya Anda yang dapat melihatnya." />
      <CatalogView profile={profile} searchParams={await searchParams} scope="saved" emptyText="Belum ada resource yang disimpan. Tekan ikon bookmark pada kartu untuk menyimpan." />
    </div>
  );
}
