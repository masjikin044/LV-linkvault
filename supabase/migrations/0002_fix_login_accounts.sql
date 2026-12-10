-- ZCNEO LinkVault — 0002: perbaiki / buat akun awal agar bisa login
-- ALTERNATIF dari `npm run fix:login`. Jalankan SATU KALI di Supabase SQL Editor (aman diulang).
--
-- TIDAK mengubah schema, tabel, kebijakan RLS, maupun data lain dari 0001_schema.sql.
-- Hanya menyentuh dua akun ini:
--   admin  →  username `admin@zorcaa.neo`  password `admin123`
--   user   →  username `user`              password `12345678`
-- Akun dicari lewat username ATAU email (tidak membuat duplikat). Jika ada: password direset, email
-- dikonfirmasi, blokir dibuka, akun diaktifkan. Jika belum ada: dibuat langsung di Supabase Auth
-- (tanpa validasi domain email, jadi tidak ditolak seperti saat lewat API).
-- Kedua akun tetap ditandai wajib ganti password pada login pertama (perilaku awal aplikasi).

do $$
declare
  acc     record;
  v_id    uuid;
  v_email text;
begin
  -- pgcrypto di Supabase berada di schema "extensions"
  perform set_config('search_path', 'public, extensions, auth', true);

  for acc in
    select * from (values
      ('admin@zorcaa.neo', 'admin123', 'admin'),
      ('user',             '12345678', 'user')
    ) as t(username, pw, role)
  loop
    v_id := null;
    v_email := null;

    -- 1) cari lewat profil (username dulu, lalu email)
    select p.id into v_id
    from public.profiles p
    where lower(p.username) = lower(acc.username) or lower(p.email) = lower(acc.username)
    order by (lower(p.username) = lower(acc.username)) desc
    limit 1;

    -- 2) profil tidak ada: mungkin user Auth sudah ada (mis. seed gagal di tengah jalan)
    if v_id is null then
      select u.id into v_id
      from auth.users u
      where lower(u.email) in (
        case when acc.username like '%@%' then lower(acc.username) else lower(acc.username) || '@zcneo.local' end,
        case when acc.username like '%@%' then lower(acc.username) else lower(acc.username) || '@zcneo.app' end
      )
      limit 1;
    end if;

    if v_id is not null then
      -- ada → reset password & buka akses
      update auth.users u set
        encrypted_password       = crypt(acc.pw, gen_salt('bf')),
        email_confirmed_at       = coalesce(u.email_confirmed_at, now()),
        banned_until             = null,
        raw_app_meta_data        = coalesce(u.raw_app_meta_data, '{}'::jsonb)
                                   || jsonb_build_object('username', acc.username, 'role', acc.role, 'must_change_password', true),
        confirmation_token       = coalesce(u.confirmation_token, ''),
        recovery_token           = coalesce(u.recovery_token, ''),
        email_change_token_new   = coalesce(u.email_change_token_new, ''),
        email_change             = coalesce(u.email_change, ''),
        updated_at               = now()
      where u.id = v_id
      returning u.email into v_email;

      -- identity email (dibutuhkan beberapa alur Auth); hanya dibuat jika belum ada
      insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
      select gen_random_uuid(), v_id, v_id::text,
             jsonb_build_object('sub', v_id::text, 'email', v_email, 'email_verified', true),
             'email', now(), now(), now()
      where not exists (select 1 from auth.identities i where i.user_id = v_id and i.provider = 'email');

      if not exists (select 1 from public.profiles where id = v_id) then
        insert into public.profiles (id, username, email, role, is_active, must_change_password)
        values (v_id, acc.username, v_email, acc.role, true, true);
      else
        update public.profiles set
          username = acc.username, email = v_email, role = acc.role,
          is_active = true, must_change_password = true
        where id = v_id;
      end if;

      raise notice '% : akun ada, password direset (%)', acc.username, v_email;
    else
      -- belum ada → buat. Trigger on_auth_user_created otomatis membuat baris profiles.
      v_id := gen_random_uuid();
      v_email := case when acc.username like '%@%' then lower(acc.username) else lower(acc.username) || '@zcneo.local' end;

      insert into auth.users (
        instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
        raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
        confirmation_token, recovery_token, email_change_token_new, email_change
      ) values (
        '00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated', v_email,
        crypt(acc.pw, gen_salt('bf')), now(),
        jsonb_build_object('provider', 'email', 'providers', jsonb_build_array('email'),
                           'username', acc.username, 'role', acc.role, 'must_change_password', true),
        '{}'::jsonb, now(), now(),
        '', '', '', ''
      );

      insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
      values (gen_random_uuid(), v_id, v_id::text,
              jsonb_build_object('sub', v_id::text, 'email', v_email, 'email_verified', true),
              'email', now(), now(), now());

      raise notice '% : dibuat (%) → %', acc.username, acc.role, v_email;
    end if;
  end loop;
end $$;

-- Cek hasil (harus 2 baris, aktif, role sesuai):
select p.username, p.email, p.role, p.is_active, p.must_change_password,
       u.email_confirmed_at is not null as email_confirmed, u.banned_until
from public.profiles p
join auth.users u on u.id = p.id
where lower(p.username) in ('admin@zorcaa.neo', 'user');
