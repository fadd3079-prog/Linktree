-- =============================================================================
-- 00004_analytics_wib_top_links_fix.sql
-- Penyempurnaan fungsi analytics dashboard agar:
--   1. Normalisasi browser memisahkan browser dalam aplikasi (TikTok, Instagram,
--      Facebook, Threads, LINE, Google App, Android WebView) dari browser umum.
--   2. dayOfWeekData SELALU mengembalikan 7 hari lengkap (Senin-Minggu, WIB),
--      dengan nilai 0 pada hari tanpa klik.
--   3. top10Links dikelompokkan berdasarkan identitas stabil (linkId UUID bila
--      tersedia, selain itu kombinasi title + url), tetap menampilkan tautan
--      yang sudah dihapus dengan flag isDeleted.
--   4. Menyertakan botCount agar dashboard jujur menampilkan jumlah klik bot
--      yang disaring.
--   5. Backfill ulang dateString ke tanggal WIB (Asia/Jakarta) secara idempoten.
--
-- Dampak pada data lama:
--   - Timestamp mentah (timestamptz/UTC) TIDAK diubah sama sekali.
--   - Hanya kolom turunan dateString yang dihitung ulang ke tanggal WIB apabila
--     masih berbeda (mis. klik pukul 00.00-06.59 WIB yang dulu tercatat H-1).
--   - Tidak ada data klik atau tautan yang dihapus.
--   - IP lama yang sudah tersimpan di database tidak diubah; IP lengkap hanya
--     dikembalikan ke service_role / API admin terautentikasi.
--
-- Aman dijalankan ulang (idempoten).
-- =============================================================================

begin;

-- 1. Pastikan kolom tambahan tersedia (idempoten jika 00002 belum dijalankan)
alter table public.click_logs
    add column if not exists "user_agent"  text    not null default '',
    add column if not exists "is_bot"      boolean not null default false,
    add column if not exists "visitor_key" text;

-- 2. Backfill ulang dateString -> tanggal WIB (Asia/Jakarta)
update public.click_logs
   set "dateString" = to_char("timestamp" at time zone 'Asia/Jakarta', 'YYYY-MM-DD')
 where "timestamp" is not null
   and "dateString" is distinct from
       to_char("timestamp" at time zone 'Asia/Jakarta', 'YYYY-MM-DD');

-- 3. Normalisasi label browser (data lama dan baru)
create or replace function public.normalize_browser_label(p_browser text)
returns text
language sql
immutable
as $$
    select case
        when p_browser is null or btrim(p_browser) = '' then 'Tidak diketahui'
        when lower(btrim(p_browser)) in ('other', 'unknown', 'tidak diketahui') then 'Tidak diketahui'
        when lower(btrim(p_browser)) in ('gsa', 'google search app', 'google app') then 'Google App'
        when lower(btrim(p_browser)) in ('chrome webview', 'android webview', 'webview') then 'Android WebView'
        when lower(btrim(p_browser)) in ('tiktok', 'tiktok in-app') then 'TikTok In-App'
        when lower(btrim(p_browser)) in ('instagram', 'instagram in-app') then 'Instagram In-App'
        when lower(btrim(p_browser)) in ('facebook', 'facebook in-app') then 'Facebook In-App'
        when lower(btrim(p_browser)) in ('threads', 'threads in-app') then 'Threads In-App'
        when lower(btrim(p_browser)) in ('line', 'line in-app') then 'LINE In-App'
        when lower(btrim(p_browser)) in ('twitter', 'x / twitter in-app') then 'X / Twitter In-App'
        when lower(btrim(p_browser)) in ('whatsapp', 'whatsapp in-app') then 'WhatsApp In-App'
        when lower(btrim(p_browser)) in ('mobile chrome', 'chrome mobile', 'chromium') then 'Chrome'
        when lower(btrim(p_browser)) in ('mobile safari', 'safari mobile') then 'Safari'
        when lower(btrim(p_browser)) in ('mobile firefox', 'firefox mobile') then 'Firefox'
        when lower(btrim(p_browser)) in ('edge', 'microsoft edge', 'edge mobile') then 'Microsoft Edge'
        when lower(btrim(p_browser)) in ('samsung internet', 'samsung browser') then 'Samsung Internet'
        when lower(btrim(p_browser)) in ('heytap', 'heytap browser', 'heytapbrowser') then 'HeyTap Browser'
        when lower(btrim(p_browser)) in ('miui', 'miui browser', 'miuibrowser') then 'MIUI Browser'
        when lower(btrim(p_browser)) in ('vivo', 'vivo browser', 'vivobrowser') then 'Vivo Browser'
        when lower(btrim(p_browser)) in ('huawei', 'huawei browser') then 'Huawei Browser'
        when lower(btrim(p_browser)) in ('ucbrowser', 'uc browser') then 'UC Browser'
        else btrim(p_browser)
    end;
$$;

-- 4. Normalisasi label OS
create or replace function public.normalize_os_label(p_os text)
returns text
language sql
immutable
as $$
    select case
        when p_os is null or btrim(p_os) = '' then 'Tidak diketahui'
        when lower(btrim(p_os)) in ('unknown', 'other', 'tidak diketahui') then 'Tidak diketahui'
        when lower(btrim(p_os)) in ('mac os', 'macos', 'macintosh') then 'macOS'
        when lower(btrim(p_os)) = 'ios' then 'iOS'
        when lower(btrim(p_os)) = 'android' then 'Android'
        when lower(btrim(p_os)) in ('chrome os', 'chromium os', 'chromeos') then 'Chrome OS'
        else btrim(p_os)
    end;
$$;

-- 5. Perbarui RPC get_dashboard_stats()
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
with base_range as (
    select *
      from public.click_logs
     where (p_from is null or "timestamp" >= p_from)
       and (p_to   is null or "timestamp" <  p_to)
),
filtered as (
    select *
      from base_range
     where (p_include_bots or coalesce("is_bot", false) = false)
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
),
dow_series as (
    select gs as dow,
           (array['Senin','Selasa','Rabu','Kamis','Jumat','Sabtu','Minggu'])[gs] as day
      from generate_series(1, 7) as gs
),
dow_agg as (
    select
        s.dow,
        s.day,
        count(f.id) filter (where f."device" = 'Mobile')::int  as "Mobile",
        count(f.id) filter (where f."device" = 'Desktop')::int as "Desktop",
        count(f.id) filter (where f."device" = 'Tablet')::int  as "Tablet",
        count(f.id) filter (where coalesce(nullif(f."device", ''), 'Tidak diketahui') not in ('Mobile', 'Desktop', 'Tablet'))::int as "Tidak diketahui",
        count(f.id)::int as total
      from dow_series s
      left join filtered f
        on extract(isodow from (f."timestamp" at time zone 'Asia/Jakarta'))::int = s.dow
     group by s.dow, s.day
),
grouped_links as (
    select
        case
            when f."linkId" ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
                then 'id:' || lower(f."linkId")
            else 'legacy:' || lower(btrim(coalesce(f."title", 'Unknown Link'))) || '||' || lower(btrim(coalesce(f."url", '')))
        end as group_key,
        max(l.title) as current_title,
        max(l.url) as current_url,
        bool_or(l."_id" is not null) as link_exists,
        (array_agg(coalesce(nullif(f."title", ''), 'Unknown Link') order by f."timestamp" desc))[1] as log_title,
        (array_agg(coalesce(nullif(f."url", ''), '') order by f."timestamp" desc))[1] as log_url,
        count(*)::int as clicks
      from filtered f
      left join public.links l
        on f."linkId" ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
       and l."_id" = f."linkId"::uuid
     group by 1
)
select jsonb_build_object(
    'timezone', 'Asia/Jakarta',
    'generatedAt', now(),
    'botCount', (select count(*) filter (where coalesce("is_bot", false) = true)::int from base_range),
    'kpi', jsonb_build_object(
        'totalClicks', (select count(*)::int from filtered),
        'uniqueVisitors', (
            select count(distinct coalesce(nullif("visitor_key", ''), nullif("ip", ''), id::text))::int
              from filtered
        ),
        'todayClicks', (
            select count(*)::int
              from public.click_logs
             where (p_include_bots or coalesce("is_bot", false) = false)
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
        select jsonb_agg(x order by x.value desc, x.name)
          from (
              select public.normalize_os_label("os") as name, count(*)::int as value
                from filtered
               group by 1
          ) x
    ), '[]'::jsonb),
    'browserBreakdown', coalesce((
        select jsonb_agg(x order by x.value desc, x.name)
          from (
              select public.normalize_browser_label("browser") as name, count(*)::int as value
                from filtered
               group by 1
          ) x
    ), '[]'::jsonb),
    'deviceBreakdown', coalesce((
        select jsonb_agg(x order by x.value desc, x.name)
          from (
              select coalesce(nullif("device", ''), 'Tidak diketahui') as name,
                     count(*)::int as value
                from filtered
               group by 1
          ) x
    ), '[]'::jsonb),
    'dayOfWeekData', coalesce((
        select jsonb_agg(
                   jsonb_build_object(
                       'dow', dow,
                       'day', day,
                       'Mobile', "Mobile",
                       'Desktop', "Desktop",
                       'Tablet', "Tablet",
                       'Tidak diketahui', "Tidak diketahui",
                       'total', total
                   )
                   order by dow
               )
          from dow_agg
    ), '[]'::jsonb),
    'top10Links', coalesce((
        select jsonb_agg(x order by x.clicks desc, x.title)
          from (
              select
                  group_key as "key",
                  coalesce(nullif(current_title, ''), log_title) as title,
                  coalesce(nullif(current_url, ''), log_url) as url,
                  (not link_exists) as "isDeleted",
                  clicks
                from grouped_links
               order by clicks desc, title
               limit 10
          ) x
    ), '[]'::jsonb)
);
$$;

revoke all on function public.get_dashboard_stats(timestamptz, timestamptz, boolean)
    from public, anon, authenticated;
grant execute on function public.get_dashboard_stats(timestamptz, timestamptz, boolean)
    to service_role;

commit;

-- =============================================================================
-- ROLLBACK MANUAL (hanya bila diperlukan):
-- Untuk mengembalikan definisi fungsi ke versi 00002, jalankan ulang bagian
-- create or replace function pada supabase/migrations/00002_dashboard_analytics.sql.
-- Tidak ada kolom atau baris data yang dihapus oleh migrasi 00004 ini.
-- =============================================================================
