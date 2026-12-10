import type { Metadata, Viewport } from "next";
import { Sora } from "next/font/google";
import { getSettings, tabTitle } from "@/lib/settings";
import "./globals.css";

const sans = Sora({ subsets: ["latin"], variable: "--font-sans", display: "swap" });

// Pengaturan website dibaca dari database, jadi jangan di-prerender statis.
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  return {
    title: tabTitle(s.site_name),
    description: s.description ?? undefined,
    icons: s.favicon_url ? { icon: s.favicon_url, apple: s.favicon_url } : undefined,
  };
}

export const viewport: Viewport = { themeColor: "#000000" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const s = await getSettings();
  return (
    <html lang="id" data-theme={s.theme} className={sans.variable}>
      <body className="min-h-screen bg-vault-bg text-vault-text antialiased">{children}</body>
    </html>
  );
}
