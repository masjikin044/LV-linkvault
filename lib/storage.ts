import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";
import { ICON_BUCKET, ICON_MAX_BYTES } from "@/lib/constants";

const TYPES: Record<string, { ext: string; mime: string }> = {
  png: { ext: "png", mime: "image/png" },
  jpg: { ext: "jpg", mime: "image/jpeg" },
  jpeg: { ext: "jpg", mime: "image/jpeg" },
  webp: { ext: "webp", mime: "image/webp" },
  svg: { ext: "svg", mime: "image/svg+xml" },
  ico: { ext: "ico", mime: "image/x-icon" },
};

const startsWith = (b: Uint8Array, sig: number[], at = 0) => sig.every((v, i) => b[at + i] === v);

/** SVG berisi script/handler/referensi eksternal ditolak (bukan sekadar dibersihkan). */
const SVG_FORBIDDEN =
  /<\s*(script|foreignObject|iframe|embed|object|audio|video|link|meta)\b|<!DOCTYPE|<!ENTITY|\son[a-z]+\s*=|javascript:|data:\s*text\/html|(?:xlink:)?href\s*=\s*["']\s*(?!#)/i;

export interface ValidIcon { bytes: Uint8Array; ext: string; mime: string }

export async function validateImageFile(file: File): Promise<ValidIcon | { error: string }> {
  if (file.size === 0) return { error: "File kosong." };
  if (file.size > ICON_MAX_BYTES) return { error: "Ukuran file maksimal 512 KB." };
  const t = TYPES[file.name.split(".").pop()?.toLowerCase() ?? ""];
  if (!t) return { error: "Format harus PNG, JPG, WEBP, SVG, atau ICO." };

  const bytes = new Uint8Array(await file.arrayBuffer());
  let ok = false;
  if (t.ext === "png") ok = startsWith(bytes, [0x89, 0x50, 0x4e, 0x47]);
  else if (t.ext === "jpg") ok = startsWith(bytes, [0xff, 0xd8, 0xff]);
  else if (t.ext === "webp") ok = startsWith(bytes, [0x52, 0x49, 0x46, 0x46]) && startsWith(bytes, [0x57, 0x45, 0x42, 0x50], 8);
  else if (t.ext === "ico") ok = startsWith(bytes, [0, 0, 1, 0]);
  else if (t.ext === "svg") {
    const text = new TextDecoder().decode(bytes);
    if (!/<svg[\s>]/i.test(text)) return { error: "File SVG tidak valid." };
    if (SVG_FORBIDDEN.test(text)) return { error: "SVG mengandung elemen tidak aman (script / referensi eksternal)." };
    ok = true;
  }
  if (!ok) return { error: "Isi file tidak cocok dengan ekstensinya." };
  return { bytes, ext: t.ext, mime: t.mime };
}

export async function uploadImage(supabase: SupabaseClient, img: ValidIcon, folder: string): Promise<{ error: string } | { url: string }> {
  const path = `${folder}/${crypto.randomUUID()}.${img.ext}`;
  const { error } = await supabase.storage.from(ICON_BUCKET).upload(path, img.bytes, {
    contentType: img.mime,
    cacheControl: "31536000",
    upsert: false,
  });
  if (error) return { error: `Upload gagal: ${error.message}` };
  const { data } = supabase.storage.from(ICON_BUCKET).getPublicUrl(path);
  return { url: data.publicUrl };
}

function pathFromUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const marker = `/storage/v1/object/public/${ICON_BUCKET}/`;
  const i = url.indexOf(marker);
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (i < 0 || !base || !url.startsWith(base)) return null;
  return decodeURIComponent(url.slice(i + marker.length));
}

export const isOwnStorageUrl = (url: string) => pathFromUrl(url) !== null;

/** Hapus file di storage hanya jika tidak ada lagi link/pengaturan yang memakainya (mis. hasil duplikasi). */
export async function removeIfUnused(url: string | null | undefined) {
  const path = pathFromUrl(url);
  if (!path || !url) return;
  const db = createAdminClient();
  const [links, logo, fav] = await Promise.all([
    db.from("links").select("id", { count: "exact", head: true }).eq("favicon_url", url),
    db.from("website_settings").select("id", { count: "exact", head: true }).eq("logo_url", url),
    db.from("website_settings").select("id", { count: "exact", head: true }).eq("favicon_url", url),
  ]);
  if ((links.count ?? 0) + (logo.count ?? 0) + (fav.count ?? 0) === 0) {
    await db.storage.from(ICON_BUCKET).remove([path]);
  }
}
