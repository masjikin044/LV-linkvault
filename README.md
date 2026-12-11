# ZCNEO LinkVault

Next.js 15 (App Router) · TypeScript · Supabase (Auth, Postgres, Storage, RLS) · Tailwind · Lucide.

## Menjalankan
1. `npm install`
2. Supabase: **Authentication → Providers → Email** → matikan *Allow new users to sign up*.
3. Jalankan `supabase/migrations/0001_schema.sql` di SQL Editor.
4. `cp .env.example .env.local` lalu isi URL, anon key, dan service role key.
5. `npm run seed` — membuat `admin@zorcaa.neo` (admin) dan `user` (user), lalu memverifikasi login keduanya.
6. `npm run test:rls` — menguji RLS terhadap database Anda.
7. `npm run typecheck && npm run dev` → http://localhost:3000

Kedua akun awal ditandai **wajib ganti password** pada login pertama.

### Tidak bisa login dengan akun awal?
`npm run seed` melewati akun yang sudah ada, jadi password lama tidak ikut berubah. Pakai salah satu (aman diulang, hanya menyentuh dua akun awal, schema & data lain tidak berubah):
- `npm run fix:login` — mencari akun lewat username/email, mereset password, mengaktifkan akun, lalu membuktikan login berhasil.
- Atau jalankan `supabase/migrations/0002_fix_login_accounts.sql` di SQL Editor (tidak perlu `.env.local`).

Login: Admin `admin@zorcaa.neo` / `admin123` · User `user` / `12345678`.

## Peta fitur
| Area | Lokasi |
|---|---|
| Login / logout / sesi / proteksi | `middleware.ts`, `actions/auth.ts`, `lib/auth/guards.ts` |
| Katalog + kartu (admin & user sama) | `components/CatalogView.tsx`, `ResourceCard.tsx`, `ResourceGrid.tsx` |
| Search, filter kategori/tag/tipe/visibilitas, sort | `components/CatalogFilters.tsx` + `lib/data/links.ts` |
| Management Link, form, ikon custom | `components/LinkForm.tsx`, `IconUploader.tsx`, `actions/links.ts`, `lib/storage.ts` |
| Tags (warna HEX, many-to-many) | `components/TagManager.tsx`, `TagPicker.tsx`, `actions/taxonomy.ts` |
| Saved / bookmark | `components/BookmarkButton.tsx`, `actions/bookmarks.ts`, `/saved` |
| Management User | `components/UserManagement.tsx`, `actions/users.ts` |
| Private Access (matriks izin) | `components/PrivateAccessManager.tsx`, `actions/access.ts` |
| Kategori, Logs, Website Settings | `/admin/categories`, `/admin/logs`, `/admin/settings` |

## Catatan keamanan
- Role/aktif diperiksa di tiga lapis: middleware (login), Server Component/Action (`requireAdmin` / `assertAdmin`), dan RLS di database.
- Service role key hanya dipakai di `lib/supabase/admin.ts` (`server-only`) dan script.
- Upload ikon: tipe + magic bytes divalidasi, maks 512 KB, SVG berisi script/handler/referensi eksternal **ditolak**.
- URL ikon: wajib https dan bukan host internal. URL resource: hanya http/https.
- Auto favicon memakai layanan favicon Google (domain resource dikirim ke Google dari browser pengguna). Untuk resource sensitif, gunakan Upload Icon.
- Bucket `link-icons` bersifat publik-baca: URL ikon resource private dapat diakses siapa pun yang mengetahui URL-nya.
- Batas percobaan login mengandalkan rate limit bawaan Supabase Auth.
# LV-Linkvault
# LV-Linkvault
# LV-linkvault
# LV-linkvault
