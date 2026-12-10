/**
 * Username → email autentikasi Supabase.
 * - Username yang sudah berbentuk email dipakai apa adanya.
 * - Selain itu: `<username>@<INTERNAL_EMAIL_DOMAIN>`.
 * Username yang terlihat user tidak berubah. Saat login, email dicari dari
 * profiles.username (server-side), jadi domain bisa berbeda per akun.
 */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isEmail(value: string) {
  return EMAIL_RE.test(value);
}

export function toAuthEmail(username: string, domain = process.env.INTERNAL_EMAIL_DOMAIN ?? "zcneo.local") {
  const u = username.trim().toLowerCase();
  return isEmail(u) ? u : `${u}@${domain}`;
}
