-- ZCNEO LinkVault — Schema + RLS (Tahap 2)
-- Jalankan di Supabase SQL Editor atau via `supabase db push`.
-- Catatan: matikan public sign-up di Auth settings (tidak ada registrasi publik).

create extension if not exists "pgcrypto";

-- ============================================================
-- Helper: updated_at
-- ============================================================
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- ============================================================
-- 1. profiles
-- ============================================================
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null,
  email text,
  role text not null default 'user' check (role in ('admin','user')),
  is_active boolean not null default true,
  must_change_password boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index profiles_username_key on public.profiles (lower(username));
create trigger profiles_updated before update on public.profiles
  for each row execute function public.set_updated_at();

-- Role dibaca dari app_metadata (hanya bisa diisi service role), BUKAN user_metadata.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, username, email, role, must_change_password)
  values (
    new.id,
    coalesce(new.raw_app_meta_data->>'username', split_part(new.email,'@',1)),
    new.email,
    case when new.raw_app_meta_data->>'role' = 'admin' then 'admin' else 'user' end,
    coalesce((new.raw_app_meta_data->>'must_change_password')::boolean, false)
  );
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================
-- Helper functions untuk RLS
-- ============================================================
create or replace function public.is_active_user()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select is_active from public.profiles where id = auth.uid()), false)
$$;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(
    (select role = 'admin' and is_active from public.profiles where id = auth.uid()), false)
$$;

-- ============================================================
-- 2. categories
-- ============================================================
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text,
  icon text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index categories_name_key on public.categories (lower(name));
create trigger categories_updated before update on public.categories
  for each row execute function public.set_updated_at();

-- ============================================================
-- 3. links
-- ============================================================
create table public.links (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 150),
  url text not null check (url ~* '^https?://'),
  description text check (char_length(description) <= 1000),
  category_id uuid references public.categories(id) on delete set null,
  resource_type text not null default 'website'
    check (resource_type in ('website','google_docs','google_drive','pdf','tool','repository','video','app','other')),
  visibility text not null default 'public' check (visibility in ('public','private')),
  favicon_type text not null default 'auto' check (favicon_type in ('auto','upload','url')),
  favicon_url text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index links_category_idx on public.links (category_id);
create index links_visibility_idx on public.links (visibility);
create index links_created_idx on public.links (created_at desc);
create index links_title_idx on public.links (lower(title));
create trigger links_updated before update on public.links
  for each row execute function public.set_updated_at();

-- ============================================================
-- 4. link_permissions (akses private per user)
-- ============================================================
create table public.link_permissions (
  id uuid primary key default gen_random_uuid(),
  link_id uuid not null references public.links(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  granted_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (link_id, user_id)
);
create index link_permissions_user_idx on public.link_permissions (user_id);

-- Bisakah user saat ini melihat link ini? (dipakai semua policy turunan)
create or replace function public.can_view_link(p_link_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select public.is_active_user() and exists (
    select 1 from public.links l
    where l.id = p_link_id
      and (
        l.visibility = 'public'
        or public.is_admin()
        or exists (select 1 from public.link_permissions p
                   where p.link_id = l.id and p.user_id = auth.uid())
      )
  )
$$;

-- ============================================================
-- 5. tags + link_tags (many-to-many)
-- ============================================================
create table public.tags (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 40),
  slug text not null unique,
  background_color text not null default '#27272a'
    check (background_color ~ '^#[0-9A-Fa-f]{6}$'),
  text_color text not null default '#e4e4e7'
    check (text_color ~ '^#[0-9A-Fa-f]{6}$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index tags_name_key on public.tags (lower(name));
create trigger tags_updated before update on public.tags
  for each row execute function public.set_updated_at();

create table public.link_tags (
  id uuid primary key default gen_random_uuid(),
  link_id uuid not null references public.links(id) on delete cascade,
  tag_id uuid not null references public.tags(id) on delete cascade,
  unique (link_id, tag_id)
);
create index link_tags_tag_idx on public.link_tags (tag_id);
create index link_tags_link_idx on public.link_tags (link_id);

-- ============================================================
-- 6. bookmarks (Saved Resources, pengganti favorites)
-- ============================================================
create table public.bookmarks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  link_id uuid not null references public.links(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, link_id)
);
create index bookmarks_user_idx on public.bookmarks (user_id, created_at desc);

-- ============================================================
-- 7. access_requests
-- ============================================================
create table public.access_requests (
  id uuid primary key default gen_random_uuid(),
  link_id uuid not null references public.links(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  message text check (char_length(message) <= 500),
  status text not null default 'pending' check (status in ('pending','approved','denied')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index access_requests_pending_key
  on public.access_requests (link_id, user_id) where status = 'pending';
create trigger access_requests_updated before update on public.access_requests
  for each row execute function public.set_updated_at();

-- ============================================================
-- 8. activity_logs (insert hanya via service role di server)
-- ============================================================
create table public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  entity_type text,
  entity_id uuid,
  metadata jsonb not null default '{}'::jsonb,  -- jangan isi password/secret
  created_at timestamptz not null default now()
);
create index activity_logs_created_idx on public.activity_logs (created_at desc);

-- ============================================================
-- 9. website_settings (satu baris)
-- ============================================================
create table public.website_settings (
  id boolean primary key default true check (id),
  site_name text not null default 'ZCNEO LinkVault',
  logo_url text,
  favicon_url text,
  description text default 'Premium Digital Resource Management System',
  footer text default '© ZCNEO LinkVault',
  theme text not null default 'dark' check (theme in ('dark','light')),
  updated_at timestamptz not null default now()
);
insert into public.website_settings default values on conflict do nothing;
create trigger website_settings_updated before update on public.website_settings
  for each row execute function public.set_updated_at();

-- ============================================================
-- Proteksi kolom sensitif profiles
-- User biasa tidak boleh mengubah role / is_active / username / email.
-- auth.uid() null = service role (server action admin) → diizinkan.
-- ============================================================
create or replace function public.guard_profile_update()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    if new.role is distinct from old.role
       or new.is_active is distinct from old.is_active
       or new.username is distinct from old.username
       or new.email is distinct from old.email
       or new.id is distinct from old.id then
      raise exception 'Not allowed to modify protected profile fields';
    end if;
  end if;
  return new;
end $$;
create trigger profiles_guard before update on public.profiles
  for each row execute function public.guard_profile_update();

-- ============================================================
-- RLS
-- ============================================================
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.links enable row level security;
alter table public.link_permissions enable row level security;
alter table public.tags enable row level security;
alter table public.link_tags enable row level security;
alter table public.bookmarks enable row level security;
alter table public.access_requests enable row level security;
alter table public.activity_logs enable row level security;
alter table public.website_settings enable row level security;

-- profiles
create policy profiles_select on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_admin());
create policy profiles_update_own on public.profiles for update to authenticated
  using (id = auth.uid() and public.is_active_user())
  with check (id = auth.uid());
create policy profiles_admin_all on public.profiles for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- categories: semua user aktif baca, admin kelola
create policy categories_select on public.categories for select to authenticated
  using (public.is_active_user());
create policy categories_admin on public.categories for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- links: public / izin / admin
create policy links_select on public.links for select to authenticated
  using (public.can_view_link(id));
create policy links_admin on public.links for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- link_permissions: user hanya melihat izin miliknya, admin kelola semua
create policy perms_select_own on public.link_permissions for select to authenticated
  using (user_id = auth.uid() and public.is_active_user());
create policy perms_admin on public.link_permissions for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- tags: baca semua user aktif, kelola hanya admin
create policy tags_select on public.tags for select to authenticated
  using (public.is_active_user());
create policy tags_admin on public.tags for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- link_tags: hanya terlihat jika link-nya terlihat (tidak bocor lewat tag)
create policy link_tags_select on public.link_tags for select to authenticated
  using (public.can_view_link(link_id));
create policy link_tags_admin on public.link_tags for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- bookmarks: pribadi per akun; simpan hanya jika berhak melihat link
create policy bookmarks_select on public.bookmarks for select to authenticated
  using (user_id = auth.uid() and public.can_view_link(link_id));
create policy bookmarks_insert on public.bookmarks for insert to authenticated
  with check (user_id = auth.uid() and public.can_view_link(link_id));
create policy bookmarks_delete on public.bookmarks for delete to authenticated
  using (user_id = auth.uid());

-- access_requests
create policy requests_select on public.access_requests for select to authenticated
  using (user_id = auth.uid() or public.is_admin());
create policy requests_insert on public.access_requests for insert to authenticated
  with check (user_id = auth.uid() and status = 'pending' and public.is_active_user());
create policy requests_admin on public.access_requests for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- activity_logs: admin baca saja; tidak ada policy insert (hanya service role)
create policy logs_select on public.activity_logs for select to authenticated
  using (public.is_admin());

-- website_settings
create policy settings_select on public.website_settings for select to authenticated
  using (true);
create policy settings_admin on public.website_settings for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- ============================================================
-- Storage: bucket ikon (publik-baca, tulis hanya admin)
-- ============================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('link-icons', 'link-icons', true, 524288,
        array['image/png','image/jpeg','image/webp','image/svg+xml','image/x-icon','image/vnd.microsoft.icon'])
on conflict (id) do nothing;

create policy "link-icons admin insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'link-icons' and public.is_admin());
create policy "link-icons admin update" on storage.objects for update to authenticated
  using (bucket_id = 'link-icons' and public.is_admin());
create policy "link-icons admin delete" on storage.objects for delete to authenticated
  using (bucket_id = 'link-icons' and public.is_admin());
