import { requireAdmin } from "@/lib/auth/guards";

// Lapis server kedua untuk seluruh /admin/* (middleware hanya memastikan sudah login).
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return children;
}
