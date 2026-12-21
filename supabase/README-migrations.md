# Migrasi database Clone-Linktree

## Urutan

1. `supabase/migrations/00001_init.sql` — skema awal: `links`, `click_logs`,
   `admins`, policy RLS longgar, fungsi increment klik.
2. `supabase/migrations/00002_dashboard_analytics.sql` — fondasi dashboard
   profesional: kolom `user_agent`/`is_bot`/`visitor_key`, index analytics,
   backfill `dateString` ke tanggal WIB, RPC `get_dashboard_stats()`
   (service_role saja), dan fungsi manual `sync_link_click_counts()`.
3. `supabase/migrations/00004_analytics_wib_top_links_fix.sql` — penyempurnaan
   normalisasi browser (in-app vs browser umum), `dayOfWeekData` selalu lengkap
   7 hari (Senin-Minggu WIB), `top10Links` dikelompokkan berdasarkan `linkId`
   (dengan penanda tautan lama bila dihapus), `botCount`, dan backfill ulang
   `dateString` ke WIB secara idempoten.
4. `supabase/migrations/00005_admin_users_allowlist.sql` — tabel allowlist
   `public.admin_users` (terhubung ke `auth.users`), RLS aktif tanpa policy
   publik (hanya `service_role`), dan menandai `public.admins` sebagai
   `DEPRECATED` tanpa menghapus tabelnya.
5. `supabase/migrations-manual/00003_rls_hardening_MANUAL.sql` — penutupan
   akses publik ke `click_logs`/`admins`. **Tidak dijalankan otomatis.**
   Baca syarat di kepala file sebelum menjalankannya.

## Menjalankan

Isi `.env.local` terlebih dahulu (lihat `.env.example`), terutama
`SUPABASE_DB_URL` untuk migrasi dan `SUPABASE_SERVICE_ROLE_KEY` untuk API
stats server. Jangan commit `.env.local`.

Perintah dari root project:

    npm run db:migrate

Runner mencatat migrasi yang sudah diterapkan di tabel
`public.schema_migrations` beserta checksum SHA-256, dan melewati file yang
sudah tercatat. Bila isi file migrasi lama berubah setelah diterapkan,
runner berhenti dan melaporkan checksum tidak cocok — buat file migrasi baru,
jangan mengedit migrasi yang sudah jalan di database live.

Alternatif manual: paste isi file SQL ke Supabase Dashboard > SQL Editor
pada project yang benar, lalu catat penerapannya.

## Catatan data

- `click_logs.timestamp` adalah waktu absolut (timestamptz). Tampilan dan
  pengelompokan harian memakai zona `Asia/Jakarta` (WIB).
- `click_logs.dateString` adalah tanggal WIB `YYYY-MM-DD`. API track harus
  menulisnya dengan tanggal WIB, bukan `toISOString().split('T')[0]` (UTC).
- `click_logs.ip` menyimpan IP lengkap. IP hanya ditampilkan di dashboard
  admin terautentikasi; jangan mengembalikan IP dari endpoint publik.
- Angka analytics dihitung dari `click_logs`. Kolom `links.clicks` dan
  `links.totalClicks` hanya cache; selaraskan manual bila perlu dengan
  `select public.sync_link_click_counts();` memakai service role/SQL Editor.
- Klik bot ditandai `is_bot = true`, tidak dihapus. RPC statistik secara
  bawaan mengecualikan bot.
