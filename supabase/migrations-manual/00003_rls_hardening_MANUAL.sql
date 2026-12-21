-- =============================================================================
-- 00003_rls_hardening_MANUAL.sql  --  JANGAN JALANKAN OTOMATIS
--
-- Migrasi ini menutup akses publik (role anon) ke click_logs dan admins,
-- dan membatasi links publik hanya untuk tautan aktif.
--
-- SYARAT SEBELUM MENJALANKAN (semuanya wajib):
--   1. Kode server sudah memakai SUPABASE_SERVICE_ROLE_KEY untuk:
--      - login admin (membaca tabel admins),
--      - CRUD tautan admin,
--      - endpoint stats / RPC get_dashboard_stats,
--      - seed/setup admin.
--      Service role key hanya di server, tidak pernah di bundle client.
--   2. Endpoint publik /api/track tetap bisa mencatat klik. Jalur yang
--      disiapkan migrasi ini: anon boleh INSERT ke click_logs dan boleh
--      execute increment_clicks (security definer), tetapi tidak boleh
--      membaca/mengubah/menghapus log.
--   3. Halaman publik hanya membaca links yang "on" = true.
--   4. Sudah backup / tahu cara rollback (lihat bagian bawah).
--
-- Bila syarat belum terpenuhi, menjalankan file ini akan memutus login admin
-- dan dashboard. File ini sengaja diletakkan di folder migrations-manual
-- agar scripts/migrate.mjs tidak menjalankannya otomatis.
-- =============================================================================

begin;

-- ---------------------------------------------------------------------------
-- links: publik hanya membaca tautan aktif
-- ---------------------------------------------------------------------------
drop policy if exists "links_all" on public.links;
drop policy if exists "links_public_read_active" on public.links;

create policy "links_public_read_active"
    on public.links
    for select
    to anon, authenticated
    using ("on" = true);

revoke all on public.links from anon, authenticated;
grant select on public.links to anon, authenticated;

-- ---------------------------------------------------------------------------
-- click_logs: publik hanya boleh insert, tidak boleh membaca IP/log
-- ---------------------------------------------------------------------------
drop policy if exists "click_logs_all" on public.click_logs;
drop policy if exists "click_logs_public_insert" on public.click_logs;

create policy "click_logs_public_insert"
    on public.click_logs
    for insert
    to anon, authenticated
    with check (true);

revoke all on public.click_logs from anon, authenticated;
grant insert on public.click_logs to anon, authenticated;

-- ---------------------------------------------------------------------------
-- admins: tidak ada akses publik sama sekali
-- ---------------------------------------------------------------------------
drop policy if exists "admins_all" on public.admins;

revoke all on public.admins from anon, authenticated;

-- ---------------------------------------------------------------------------
-- increment_clicks: security definer agar klik publik tetap terhitung
-- walau anon tidak punya hak update ke links.
-- ---------------------------------------------------------------------------
create or replace function public.increment_clicks(p_id uuid)
returns void
language sql
security definer
set search_path = public
as $$
    update public.links
       set "clicks" = "clicks" + 1,
           "totalClicks" = "totalClicks" + 1,
           "updatedAt" = now()
     where "_id" = p_id
       and "on" = true;
$$;

create or replace function public.increment_clicks_by_title(p_title text)
returns void
language sql
security definer
set search_path = public
as $$
    update public.links
       set "clicks" = "clicks" + 1,
           "totalClicks" = "totalClicks" + 1,
           "updatedAt" = now()
     where "_id" = (
               select "_id"
                 from public.links
                where "title" = p_title
                  and "on" = true
                order by "order", "_id"
                limit 1
           );
$$;

revoke all on function public.increment_clicks(uuid) from public;
revoke all on function public.increment_clicks_by_title(text) from public;
grant execute on function public.increment_clicks(uuid) to anon, authenticated;
grant execute on function public.increment_clicks_by_title(text) to anon, authenticated;

commit;

-- =============================================================================
-- ROLLBACK DARURAT (kembali ke policy longgar 00001, hanya bila dashboard
-- putus dan harus dipulihkan cepat; jalankan manual, bukan otomatis):
--
-- begin;
-- drop policy if exists "links_public_read_active" on public.links;
-- drop policy if exists "click_logs_public_insert" on public.click_logs;
-- create policy "links_all" on public.links for all using (true) with check (true);
-- create policy "click_logs_all" on public.click_logs for all using (true) with check (true);
-- create policy "admins_all" on public.admins for all using (true) with check (true);
-- grant all on public.links to anon, authenticated;
-- grant all on public.click_logs to anon, authenticated;
-- grant all on public.admins to anon, authenticated;
-- commit;
-- =============================================================================
