-- =============================================================================
-- 00005_admin_users_allowlist.sql
-- Migrasi otorisasi admin terpisah dari autentikasi (Supabase Auth).
--
-- Isi:
--   1. Membuat tabel allowlist public.admin_users terhubung ke auth.users(id).
--   2. Mengaktifkan RLS ketat tanpa policy publik/anon/authenticated:
--      hanya service_role yang boleh membaca/menulis.
--   3. Menandai tabel lama public.admins sebagai DEPRECATED (TIDAK di-drop).
--
-- Aman dijalankan ulang (idempoten). Tidak menghapus data klik, tautan,
-- maupun akun lama pada public.admins.
--
-- INSTRUKSI MANUAL SETELAH MIGRASI:
--   1. Pastikan user admin sudah ada di Supabase Dashboard > Authentication > Users.
--   2. Aktifkan Email Confirmation di Authentication > Providers > Email
--      dan aktifkan CAPTCHA (Turnstile/hCaptcha) di Authentication > Security
--      bila diinginkan.
--   3. Isi ADMIN_ALLOWLIST_EMAIL di .env.local (nama saja, tanpa password) lalu
--      jalankan `npm run db:seed-admin` untuk memasukkan user tersebut ke
--      public.admin_users secara idempoten.
-- =============================================================================

begin;

create table if not exists public.admin_users (
    "user_id"      uuid        primary key references auth.users(id) on delete cascade,
    "email"        text        not null,
    "role"         text        not null default 'admin' check ("role" in ('admin', 'superadmin')),
    "display_name" text        not null default '',
    "mfa_required" boolean     not null default false,
    "created_at"   timestamptz not null default now(),
    "updated_at"   timestamptz not null default now()
);

create unique index if not exists admin_users_email_lower_idx
    on public.admin_users (lower("email"));

comment on table public.admin_users is
    'Allowlist akun Supabase Auth yang diizinkan mengakses dashboard dan API admin. Hanya service_role yang boleh akses.';
comment on column public.admin_users."mfa_required" is
    'Fondasi MFA TOTP opsional. False secara default agar login tidak dipaksa memakai MFA sekarang.';

-- RLS aktif tanpa policy untuk anon/authenticated (deny-by-default)
alter table public.admin_users enable row level security;

revoke all on public.admin_users from public, anon, authenticated;
grant select, insert, update, delete on public.admin_users to service_role;

-- Tandai tabel admins lama sebagai DEPRECATED (jangan di-drop pada migrasi ini)
do $$
begin
    if to_regclass('public.admins') is not null then
        comment on table public.admins is
            'DEPRECATED: login bcrypt custom sudah digantikan Supabase Auth + public.admin_users. Hapus pada migrasi terpisah setelah masa transisi selesai.';
    end if;
end;
$$;

commit;

-- =============================================================================
-- RENCANA PENGHAPUSAN TABEL public.admins (SETELAH MASA TRANSISI):
--   1. Pastikan semua admin sudah login sukses via Supabase Auth + admin_users.
--   2. Export backup tabel public.admins bila diperlukan untuk arsip.
--   3. Buat migrasi terpisah `00006_drop_legacy_admins.sql`: drop table public.admins;
--
-- ROLLBACK MANUAL (hanya bila migrasi ini perlu dibatalkan sebelum dipakai):
-- begin;
-- drop table if exists public.admin_users;
-- commit;
-- =============================================================================
