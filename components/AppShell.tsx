"use client";

import { useState } from "react";
import { Navbar } from "@/components/Navbar";
import { Sidebar, type NavItem } from "@/components/Sidebar";
import { ToastProvider } from "@/components/ToastNotification";

export function AppShell({
  nav, username, role, siteName, logoUrl, footer, children,
}: {
  nav: NavItem[]; username: string; role: string; siteName: string;
  logoUrl: string | null; footer: string | null; children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <ToastProvider>
      <Sidebar items={nav} siteName={siteName} logoUrl={logoUrl} open={open} onClose={() => setOpen(false)} />
      <div className="flex min-h-screen flex-col lg:pl-64">
        <Navbar username={username} role={role} logoUrl={logoUrl} onMenu={() => setOpen(true)} />
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">{children}</main>
        {footer && <footer className="border-t border-vault-border px-6 py-4 text-center text-xs text-vault-muted">{footer}</footer>}
      </div>
    </ToastProvider>
  );
}
