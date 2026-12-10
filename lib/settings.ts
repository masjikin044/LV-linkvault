import "server-only";
import { cache } from "react";
import { createAdminClient } from "@/lib/supabase/admin";

export interface SiteSettings {
  site_name: string;
  logo_url: string | null;
  favicon_url: string | null;
  description: string | null;
  footer: string | null;
  theme: "dark" | "light";
}

export const DEFAULT_SETTINGS: SiteSettings = {
  site_name: "ZCNEO LinkVault",
  logo_url: null,
  favicon_url: null,
  description: "Premium Digital Resource Management System",
  footer: "© ZCNEO LinkVault",
  theme: "dark",
};

/** Dibaca dengan service role karena halaman login (belum terautentikasi) juga memakainya. Hanya kolom non-sensitif. */
export const getSettings = cache(async (): Promise<SiteSettings> => {
  try {
    const { data } = await createAdminClient()
      .from("website_settings")
      .select("site_name, logo_url, favicon_url, description, footer, theme")
      .maybeSingle();
    return { ...DEFAULT_SETTINGS, ...(data ?? {}) };
  } catch {
    return DEFAULT_SETTINGS;
  }
});

export const tabTitle = (name: string) => (name === "ZCNEO LinkVault" ? "ZCNEO | LinkVault" : name);
