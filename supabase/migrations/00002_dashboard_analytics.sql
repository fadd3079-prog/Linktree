-- =============================================================================
-- 00002_dashboard_analytics.sql
-- Fondasi dashboard admin profesional untuk Clone-Linktree.
--
-- Isi:
--   1. Kolom tambahan click_logs: user_agent, is_bot, visitor_key.
--   2. Index untuk query analytics (rentang waktu, tautan, browser/OS/device).
--   3. Backfill dateString menjadi tanggal WIB (Asia/Jakarta).
--      Sebelumnya dateString dibuat dari tanggal UTC di API track, sehingga
--      klik pukul 00.00-06.59 WIB tercatat sebagai hari sebelumnya.
--   4. RPC get_dashboard_stats(): semua angka analytics dihitung dari
--      click_logs (satu sumber kebenaran), pengelompokan harian memakai
--      tanggal WIB, IP dikembalikan lengkap untuk admin.
--   5. Fungsi sync_link_click_counts() manual untuk menyelaraskan kolom
--      clicks/totalClicks di tabel links dari click_logs bila diperlukan.
--
-- Aman dijalankan ulang (idempoten). Tidak menghapus data apa pun.
-- RPC hanya boleh dieksekusi service_role: API stats di server harus memakai
-- SUPABASE_SERVICE_ROLE_KEY dan tetap memeriksa sesi admin sebelum memanggil.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 1. Kolom tambahan
-- ---------------------------------------------------------------------------
alter table public.click_logs
    add column if not exists "user_agent"  text    not null default '',
    add column if not exists "is_bot"      boolean not null default false,
    add column if not exists "visitor_key" text;

comment on column public.click_logs."user_agent" is
    'User-Agent mentah saat klik dicatat, untuk normalisasi browser/OS dan audit.';
comment on column public.click_logs."is_bot" is
    'True bila klik terindikasi bot/crawler pratinjau tautan. Data tidak dihapus.';
comment on column public.click_logs."visitor_key" is
    'Hash stabil IP+User-Agent dari server untuk unique visitors. Bukan identitas orang.';
comment on column public.click_logs."dateString" is
    'Tanggal klik dalam zona Asia/Jakarta (WIB), format YYYY-MM-DD.';
comment on column public.click_logs."ip" is
    'IP visitor lengkap. Hanya ditampilkan di dashboard admin terautentikasi.';

-- ---------------------------------------------------------------------------
-- 2. Index analytics
-- ---------------------------------------------------------------------------
create index if not exists click_logs_timestamp_device_idx
    on public.click_logs ("timestamp" desc, "device");
create index if not exists click_logs_title_time_idx
    on public.click_logs ("title", "timestamp" desc);
create index if not exists click_logs_linkid_time_idx
    on public.click_logs ("linkId", "timestamp" desc);
create index if not exists click_logs_browser_idx
    on public.click_logs ("browser");
create index if not exists click_logs_os_idx
    on public.click_logs ("os");
create index if not exists click_logs_device_idx
    on public.click_logs ("device");
create index if not exists click_logs_visitor_key_idx
    on public.click_logs ("visitor_key");
create index if not exists click_logs_is_bot_time_idx
    on public.click_logs ("is_bot", "timestamp" desc);

-- ---------------------------------------------------------------------------
-- 3. Backfill dateString -> tanggal WIB
-- ---------------------------------------------------------------------------
update public.click_logs
   set "dateString" = to_char("timestamp" at time zone 'Asia/Jakarta', 'YYYY-MM-DD')
 where "timestamp" is not null
   and "dateString" is distinct from
       to_char("timestamp" at time zone 'Asia/Jakarta', 'YYYY-MM-DD');

-- ---------------------------------------------------------------------------
-- 4. Normalisasi label browser/OS untuk data lama dan baru
-- ---------------------------------------------------------------------------
create or replace function public.normalize_browser_label(p_browser text)
returns text
language sql
immutable
as $$
    select case
        when p_browser is null or btrim(p_browser) = '' then 'Tidak diketahui'
        when lower(p_browser) in ('other', 'unknown') then 'Tidak diketahui'
        when lower(p_browser) = 'gsa' then 'Google Search App'
        when lower(p_browser) = 'chrome webview' then 'Chrome WebView'
        when lower(p_browser) = 'mobile chrome' then 'Mobile Chrome'
        when lower(p_browser) = 'mobile safari' then 'Mobile Safari'
        when lower(p_browser) = 'samsung internet' then 'Samsung Internet'
        when lower(p_browser) = 'miui browser' then 'MIUI Browser'
        when lower(p_browser) = 'vivo browser' then 'Vivo Browser'
        when lower(p_browser) = 'heytap' then 'HeyTap Browser'
        else p_browser
    end;
$$;

create or replace function public.normalize_os_label(p_os text)
returns text
language sql
immutable
as $$
    select case
        when p_os is null or btrim(p_os) = '' then 'Tidak diketahui'
        when lower(p_os) in ('unknown', 'other') then 'Tidak diketahui'
        else p_os
    end;
$$;

-- ---------------------------------------------------------------------------
-- 5. RPC statistik dashboard (sumber kebenaran: click_logs, waktu WIB)
--    p_from / p_to boleh null untuk sepanjang masa.
--    Rentang bersifat [p_from, p_to).
-- ---------------------------------------------------------------------------
create or replace function public.get_dashboard_stats(
    p_from timestamptz default null,
    p_to   timestamptz default null,
    p_include_bots boolean default false
)
returns jsonb
language sql
stable
security invoker
set search_path = public
as $$
with filtered as (
    select *
      from public.click_logs
     where (p_from is null or "timestamp" >= p_from)
       and (p_to   is null or "timestamp" <  p_to)
       and (p_include_bots or "is_bot" = false)
),
bounds as (
    select
        coalesce(
            (p_from at time zone 'Asia/Jakarta')::date,
            (select min(("timestamp" at time zone 'Asia/Jakarta')::date) from filtered),
            (now() at time zone 'Asia/Jakarta')::date
        ) as start_date,
        coalesce(
            ((p_to - interval '1 microsecond') at time zone 'Asia/Jakarta')::date,
            (now() at time zone 'Asia/Jakarta')::date
        ) as end_date
),
daily as (
    select
        d::date as wib_date,
        count(f.id)::int as clicks
      from bounds b
      cross join lateral generate_series(b.start_date, b.end_date, interval '1 day') as d
      left join filtered f
        on (f."timestamp" at time zone 'Asia/Jakarta')::date = d::date
     group by d::date
)
select jsonb_build_object(
    'timezone', 'Asia/Jakarta',
    'generatedAt', now(),
    'kpi', jsonb_build_object(
        'totalClicks', (select count(*)::int from filtered),
        'uniqueVisitors', (
            select count(distinct coalesce(nullif("visitor_key", ''), nullif("ip", ''), id::text))::int
              from filtered
        ),
        'todayClicks', (
            select count(*)::int
              from public.click_logs
             where (p_include_bots or "is_bot" = false)
               and ("timestamp" at time zone 'Asia/Jakarta')::date
                   = (now() at time zone 'Asia/Jakarta')::date
        ),
        'totalLinks', (select count(*)::int from public.links),
        'activeLinks', (select count(*)::int from public.links where "on" = true)
    ),
    'dailyTrends', coalesce((
        select jsonb_agg(
                   jsonb_build_object('date', to_char(wib_date, 'YYYY-MM-DD'), 'clicks', clicks)
                   order by wib_date
               )
          from daily
    ), '[]'::jsonb),
    'osBreakdown', coalesce((
        select jsonb_agg(x order by x.value desc)
          from (
              select public.normalize_os_label("os") as name, count(*)::int as value
                from filtered
               group by 1
          ) x
    ), '[]'::jsonb),
    'browserBreakdown', coalesce((
        select jsonb_agg(x order by x.value desc)
          from (
              select public.normalize_browser_label("browser") as name, count(*)::int as value
                from filtered
               group by 1
          ) x
    ), '[]'::jsonb),
    'deviceBreakdown', coalesce((
        select jsonb_agg(x order by x.value desc)
          from (
              select coalesce(nullif("device", ''), 'Tidak diketahui') as name,
                     count(*)::int as value
                from filtered
               group by 1
          ) x
    ), '[]'::jsonb),
    'dayOfWeekData', coalesce((
        select jsonb_agg(x order by x.dow)
          from (
              select
                  extract(isodow from ("timestamp" at time zone 'Asia/Jakarta'))::int as dow,
                  (array['Senin','Selasa','Rabu','Kamis','Jumat','Sabtu','Minggu'])[
                      extract(isodow from ("timestamp" at time zone 'Asia/Jakarta'))::int
                  ] as day,
                  count(*) filter (where "device" = 'Mobile')::int  as "Mobile",
                  count(*) filter (where "device" = 'Desktop')::int as "Desktop",
                  count(*) filter (where "device" = 'Tablet')::int  as "Tablet",
                  count(*)::int as total
                from filtered
               group by 1, 2
          ) x
    ), '[]'::jsonb),
    'top10Links', coalesce((
        select jsonb_agg(x order by x.clicks desc, x.title)
          from (
              select
                  coalesce(nullif("title", ''), 'Unknown Link') as title,
                  coalesce(nullif("url", ''), '') as url,
                  count(*)::int as clicks
                from filtered
               group by 1, 2
               order by clicks desc, title
               limit 10
          ) x
    ), '[]'::jsonb),
    'recentLogs', coalesce((
        select jsonb_agg(x order by x."timestamp" desc)
          from (
              select
                  id,
                  "timestamp",
                  to_char("timestamp" at time zone 'Asia/Jakarta',
                          'DD Mon YYYY, HH24.MI.SS') || ' WIB' as time_wib,
                  "title",
                  "url",
                  "origin",
                  "referer",
                  public.normalize_os_label("os") as os,
                  public.normalize_browser_label("browser") as browser,
                  "device",
                  "ip",
                  "is_bot"
                from filtered
               order by "timestamp" desc
               limit 10
          ) x
    ), '[]'::jsonb)
);
$$;

revoke all on function public.get_dashboard_stats(timestamptz, timestamptz, boolean)
    from public, anon, authenticated;
grant execute on function public.get_dashboard_stats(timestamptz, timestamptz, boolean)
    to service_role;

-- ---------------------------------------------------------------------------
-- 6. Sinkronisasi manual kolom klik links dari click_logs.
--    Klik ber-linkId UUID dipetakan ke tautan itu. Klik lama tanpa linkId
--    dipetakan ke tautan pertama (order terkecil) dengan judul yang sama,
--    supaya tautan duplikat berjudul sama tidak menerima angka dobel.
--    Fungsi ini TIDAK dijalankan otomatis oleh migrasi.
-- ---------------------------------------------------------------------------
create or replace function public.sync_link_click_counts()
returns integer
language plpgsql
security invoker
set search_path = public
as $$
declare
    updated_count integer;
begin
    with by_id as (
        select "linkId"::uuid as link_id, count(*)::int as c
          from public.click_logs
         where "linkId" ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
         group by 1
    ),
    legacy as (
        select title, count(*)::int as c
          from public.click_logs
         where "linkId" is null
            or "linkId" !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
         group by title
    ),
    first_by_title as (
        select distinct on (title) "_id", title
          from public.links
         order by title, "order", "_id"
    ),
    totals as (
        select l."_id",
               coalesce(b.c, 0) + coalesce(g.c, 0) as c
          from public.links l
          left join by_id b on b.link_id = l."_id"
          left join first_by_title f on f."_id" = l."_id"
          left join legacy g on g.title = f.title
    )
    update public.links l
       set "clicks" = t.c,
           "totalClicks" = t.c,
           "updatedAt" = now()
      from totals t
     where l."_id" = t."_id"
       and (l."clicks" is distinct from t.c
            or l."totalClicks" is distinct from t.c);

    get diagnostics updated_count = row_count;
    return updated_count;
end;
$$;

revoke all on function public.sync_link_click_counts()
    from public, anon, authenticated;
grant execute on function public.sync_link_click_counts()
    to service_role;

-- Tabel pencatat migrasi (dibuat juga oleh scripts/migrate.mjs).
-- RLS aktif tanpa policy publik: hanya postgres/service_role yang bisa akses.
create table if not exists public.schema_migrations (
    filename   text primary key,
    checksum   text not null,
    applied_at timestamptz not null default now()
);
alter table public.schema_migrations enable row level security;
revoke all on public.schema_migrations from anon, authenticated;
