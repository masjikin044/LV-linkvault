import { hostnameOf } from "@/lib/validation/url";

export function faviconFor(url: string): string | null {
  const host = hostnameOf(url);
  return host ? `https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=128` : null;
}

/** Sumber gambar ikon sebuah resource sesuai pengaturan admin (auto / upload / url). */
export function resolveIconSrc(l: { url: string; favicon_type: string; favicon_url: string | null }): string | null {
  if ((l.favicon_type === "upload" || l.favicon_type === "url") && l.favicon_url) return l.favicon_url;
  return faviconFor(l.url);
}
