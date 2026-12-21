-- =============================================================================
-- Linktree Clone - Supabase (PostgreSQL) initial schema
-- Project : xgbbfeanhvxptmpclrxn
-- Jalankan via `npm run db:migrate` atau paste ke Supabase Dashboard > SQL Editor
-- =============================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- 1. links : daftar tautan yang tampil di halaman utama & dashboard admin
-- ---------------------------------------------------------------------------
create table if not exists public.links (
    "_id"        uuid primary key default gen_random_uuid(),
    "title"      text        not null default '',
    "subtitle"   text        not null default '',
    "badge"      text        not null default '',
    "url"        text        not null default '',
    "type"       text        not null default 'Core Services & Portfolio',
    "icon"       text        not null default '/web.svg',
    "featured"   boolean     not null default false,
    "on"         boolean     not null default true,
    "order"      integer     not null default 0,
    "clicks"     integer     not null default 0,
    "totalClicks" integer    not null default 0,
    "createdAt"  timestamptz not null default now(),
    "updatedAt"  timestamptz not null default now()
);

create index if not exists links_order_idx on public.links ("order", "_id");
create index if not exists links_clicks_idx on public.links ("clicks" desc);

-- ---------------------------------------------------------------------------
-- 2. click_logs : log setiap klik tautan (untuk statistik dashboard)
-- ---------------------------------------------------------------------------
create table if not exists public.click_logs (
    "id"         uuid primary key default gen_random_uuid(),
    "linkId"     text,
    "title"      text        not null default 'Unknown Link',
    "url"        text        not null default '',
    "device"     text        not null default 'Desktop',
    "browser"    text        not null default 'Other',
    "os"         text        not null default 'Unknown',
    "origin"     text        not null default '',
    "referer"    text        not null default '',
    "ip"         text        not null default 'unknown',
    "timestamp"  timestamptz not null default now(),
    "dateString" text
);

create index if not exists click_logs_date_idx on public.click_logs ("dateString");
create index if not exists click_logs_time_idx on public.click_logs ("timestamp" desc);
create index if not exists click_logs_ip_idx   on public.click_logs ("ip");

-- ---------------------------------------------------------------------------
-- 3. admins : akun yang boleh masuk ke dashboard admin
--    `id` disamakan dengan uid Supabase Auth (auth.users.id) bila ada.
-- ---------------------------------------------------------------------------
create table if not exists public.admins (
    "id"        uuid primary key default gen_random_uuid(),
    "username"  text        not null,
    "email"     text        not null unique,
    "password"  text        not null,
    "role"      text        not null default 'admin',
    "brand"     text        not null default 'Fadd Graphics',
    "createdAt" timestamptz not null default now()
);

create index if not exists admins_username_idx on public.admins ("username");

-- ---------------------------------------------------------------------------
-- 4. Row Level Security
--    API routes memakai publishable key (role `anon`), jadi role anon +
--    authenticated diizinkan. Authentikasi aplikasi tetap ditangani NextAuth.
-- ---------------------------------------------------------------------------
alter table public.links      enable row level security;
alter table public.click_logs enable row level security;
alter table public.admins     enable row level security;

drop policy if exists "links_all"      on public.links;
drop policy if exists "click_logs_all" on public.click_logs;
drop policy if exists "admins_all"     on public.admins;

create policy "links_all"      on public.links      for all using (true) with check (true);
create policy "click_logs_all" on public.click_logs for all using (true) with check (true);
create policy "admins_all"     on public.admins     for all using (true) with check (true);

grant usage on schema public to anon, authenticated;
grant all on public.links      to anon, authenticated;
grant all on public.click_logs to anon, authenticated;
grant all on public.admins     to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 5. Fungsi bantu: penambahan klik yang atomik (dipakai lewat supabase.rpc)
-- ---------------------------------------------------------------------------
create or replace function public.increment_clicks(p_id uuid)
returns void
language sql
security invoker
set search_path = public
as $$
    update public.links set "clicks" = "clicks" + 1, "updatedAt" = now()
     where "_id" = p_id;
$$;

create or replace function public.increment_clicks_by_title(p_title text)
returns void
language sql
security invoker
set search_path = public
as $$
    update public.links set "clicks" = "clicks" + 1, "updatedAt" = now()
     where "title" = p_title;
$$;

grant execute on function public.increment_clicks(uuid)          to anon, authenticated;
grant execute on function public.increment_clicks_by_title(text) to anon, authenticated;
