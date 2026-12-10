"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bookmark, Folder, LayoutDashboard, Link2, ScrollText, Settings, ShieldCheck, Tags, UserCircle, Users, X,
  type LucideIcon,
} from "lucide-react";
import { Logo } from "@/components/Logo";

const ICONS: Record<string, LucideIcon> = {
  dashboard: LayoutDashboard, links: Link2, users: Users, access: ShieldCheck, categories: Folder,
  tags: Tags, saved: Bookmark, logs: ScrollText, settings: Settings, profile: UserCircle,
};
export interface NavItem { href: string; label: string; icon: keyof typeof ICONS }

export function Sidebar({
  items, siteName, logoUrl, open, onClose,
}: { items: NavItem[]; siteName: string; logoUrl: string | null; open: boolean; onClose: () => void }) {
  const pathname = usePathname();
  const active = (href: string) => (href === "/admin" || href === "/dashboard" ? pathname === href : pathname.startsWith(href));

  return (
    <>
      {open && <div className="fixed inset-0 z-30 bg-black/60 lg:hidden" onClick={onClose} aria-hidden />}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-vault-border bg-vault-panel transition-transform duration-200 lg:translate-x-0 ${open ? "translate-x-0" : "-translate-x-full"}`}
        aria-label="Navigasi utama"
      >
        <div className="flex h-16 items-center justify-between gap-3 border-b border-vault-border px-5">
          <div className="flex min-w-0 items-center gap-3">
            <Logo src={logoUrl} className="h-7" />
            <span className="truncate text-sm font-semibold">{siteName}</span>
          </div>
          <button type="button" onClick={onClose} aria-label="Tutup menu" className="rounded-lg p-1.5 text-vault-muted hover:text-vault-text lg:hidden">
            <X className="h-4 w-4" />
          </button>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto p-3">
          {items.map((it) => {
            const Icon = ICONS[it.icon];
            const on = active(it.href);
            return (
              <Link
                key={it.href}
                href={it.href}
                onClick={onClose}
                aria-current={on ? "page" : undefined}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition ${on ? "bg-vault-raised font-medium text-vault-text" : "text-vault-muted hover:bg-vault-raised/60 hover:text-vault-text"}`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden />
                {it.label}
              </Link>
            );
          })}
        </nav>
      </aside>
    </>
  );
}
