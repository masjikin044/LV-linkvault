"use client";

import { LogOut, Menu } from "lucide-react";
import { logoutAction } from "@/actions/auth";
import { Logo } from "@/components/Logo";

export function Navbar({
  username, role, logoUrl, onMenu,
}: { username: string; role: string; logoUrl: string | null; onMenu: () => void }) {
  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-vault-border bg-vault-bg/85 px-4 backdrop-blur sm:px-6">
      <div className="flex items-center gap-3">
        <button type="button" onClick={onMenu} aria-label="Buka menu" className="rounded-lg p-2 text-vault-muted hover:bg-vault-raised hover:text-vault-text lg:hidden">
          <Menu className="h-5 w-5" />
        </button>
        <Logo src={logoUrl} className="h-6 lg:hidden" />
      </div>
      <div className="flex items-center gap-3">
        <div className="text-right leading-tight">
          <p className="max-w-[10rem] truncate text-sm font-medium">{username}</p>
          <p className="text-xs capitalize text-vault-muted">{role}</p>
        </div>
        <form action={logoutAction}>
          <button type="submit" className="btn btn-ghost px-3 py-2" aria-label="Logout">
            <LogOut className="h-4 w-4" /> <span className="hidden sm:inline">Logout</span>
          </button>
        </form>
      </div>
    </header>
  );
}
