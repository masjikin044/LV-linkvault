import { requireUser } from "@/lib/auth/guards";
import { redirect } from "next/navigation";
import { getSettings } from "@/lib/settings";
import { AppShell } from "@/components/AppShell";
import type { NavItem } from "@/components/Sidebar";

const USER_NAV: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: "dashboard" },
  { href: "/saved", label: "Saved Resources", icon: "saved" },
  { href: "/profile", label: "Profile", icon: "profile" },
];

const ADMIN_NAV: NavItem[] = [
  { href: "/admin", label: "Dashboard", icon: "dashboard" },
  { href: "/admin/links", label: "Management Link", icon: "links" },
  { href: "/admin/users", label: "Management User", icon: "users" },
  { href: "/admin/access", label: "Private Access", icon: "access" },
  { href: "/admin/categories", label: "Categories", icon: "categories" },
  { href: "/admin/tags", label: "Tags", icon: "tags" },
  { href: "/admin/saved", label: "Saved & Analytics", icon: "saved" },
  { href: "/admin/logs", label: "Activity Logs", icon: "logs" },
  { href: "/admin/settings", label: "Website Settings", icon: "settings" },
  { href: "/profile", label: "Profile", icon: "profile" },
];

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireUser();
  if (profile.must_change_password) redirect("/change-password");
  const s = await getSettings();
  return (
    <AppShell
      nav={profile.role === "admin" ? ADMIN_NAV : USER_NAV}
      username={profile.username}
      role={profile.role}
      siteName={s.site_name}
      logoUrl={s.logo_url}
      footer={s.footer}
    >
      {children}
    </AppShell>
  );
}
