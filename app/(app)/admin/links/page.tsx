import { requireAdmin } from "@/lib/auth/guards";
import { CatalogView } from "@/components/CatalogView";
import { PageHeader } from "@/components/PageHeader";

export const metadata = { title: "Management Link" };

export default async function ManageLinks({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const me = await requireAdmin();
  return (
    <div>
      <PageHeader title="Management Link" description="Tambah, edit, duplikat, dan hapus resource. Tampilan kartu sama dengan yang dilihat user." />
      <CatalogView profile={me} searchParams={await searchParams} showAdd />
    </div>
  );
}
