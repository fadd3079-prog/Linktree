# Linktree - Fadd Graphics

Aplikasi link hub dan dashboard analitik modern pengganti `Clone-Linktree` (Next.js 12). Identitas visual halaman publik dipertahankan agar selaras dengan versi lama (`bg.png`, avatar squircle/hex, tipografi Inter, gradasi nama, tema terang/gelap, kartu tautan & highlight featured), sedangkan seluruh teknologi, autentikasi, dan panel admin dibangun ulang di atas arsitektur modern.

## Stack

- **Framework**: Next.js 16 (App Router, `src/`, TypeScript, React 19)
- **Styling & UI**: Tailwind CSS v4 + shadcn/ui + Lucide Icons + `next-themes` + Sonner
- **Autentikasi & Database**: Supabase (`@supabase/ssr` + `@supabase/supabase-js`)
- **Form & Validasi**: React Hook Form + Zod
- **Data & Visualisasi**: TanStack Table, Recharts (via shadcn Chart), `date-fns` (`Asia/Jakarta`)
- **Interaksi**: `dnd-kit` untuk drag-and-drop urutan tautan
- **Analitik User-Agent**: `ua-parser-js`

Autentikasi memakai Supabase Auth resmi dengan cookie httpOnly melalui `@supabase/ssr` dan `src/proxy.ts`. Otorisasi admin memeriksa allowlist `public.admin_users` secara server-side (fail-closed) menggunakan service role yang hanya hidup di server (`import "server-only"`).

## Menjalankan Secara Lokal

```bash
npm install
cp .env.example .env.local   # isi variabel sesuai project Supabase Anda
npm run dev                  # http://localhost:3000
```

- Halaman publik: `/`
- Dashboard admin: `/admin`
- Manajemen tautan: `/admin/links`
- Log klik: `/admin/logs`
- Login admin: `/admin/login`

## Environment Variables

Lihat [.env.example](.env.example). Variabel yang dibutuhkan:

| Variabel | Keterangan |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | URL proyek Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Anon / publishable key (aman untuk client) |
| `SUPABASE_SERVICE_ROLE_KEY` | Service role / secret key (**server saja**, jangan pakai prefix `NEXT_PUBLIC_`) |
| `SUPABASE_DB_URL` | Opsional, hanya untuk kebutuhan CLI/migrasi manual |
| `NEXT_PUBLIC_SITE_URL` | Origin kanonis aplikasi (mis. `http://localhost:3000` atau domain produksi) |

`.env.local` diabaikan oleh `.gitignore` dan tidak pernah di-commit.

## Sumber Data & Skema Database

Seluruh tautan dan analitik dibaca langsung dari database Supabase (tanpa hardcode atau data fallback lokal):

- `public.links` (`_id`, `title`, `subtitle`, `badge`, `url`, `type`, `icon`, `featured`, `on`, `order`, `clicks`, `totalClicks`)
- `public.click_logs` (log klik lengkap dengan `device`, `browser`, `os`, `ip`, `user_agent`, `is_bot`, `visitor_key`, `dateString` WIB)
- `public.admin_users` (allowlist admin `user_id`, `email`, `role`, `display_name`)
- RPC `public.get_dashboard_stats(p_from, p_to, p_include_bots)` dan `public.increment_clicks(p_id)`

### Konfigurasi Supabase Auth

Di **Supabase Dashboard > Authentication > URL Configuration**:
- **Site URL**: `http://localhost:3000` (lokal) atau domain produksi.
- **Redirect URLs**: tambahkan `<origin>/auth/callback` (dan `<origin>/admin/reset-password` bila diperlukan).

## Struktur Folder

```text
src/
  app/
    page.tsx                       # Halaman publik ISR (revalidate 3600 + revalidatePath setelah CRUD)
    admin/
      login/page.tsx               # Login & lupa password (Supabase Auth)
      reset-password/page.tsx      # Form ubah password setelah recovery callback
      (panel)/
        layout.tsx                 # Proteksi server-side requireAdmin() + sidebar/header
        page.tsx                   # Dashboard KPI, grafik WIB, Top 10, recent logs
        links/page.tsx             # CRUD tautan + drag-and-drop reorder
        logs/page.tsx              # TanStack Table log klik + ekspor CSV
    api/
      track/route.ts               # Pencatatan klik non-blocking (IP, UA, bot, visitor_key, WIB)
      admin/
        stats/route.ts             # API terproteksi statistik dashboard
        links/route.ts             # API terproteksi daftar tautan
        logs/route.ts              # API terproteksi log klik
    auth/callback/route.ts         # Exchange PKCE code Supabase Auth (redirect internal aman)
  components/
    public/link-list.tsx           # Ikon sosial & kartu tautan publik
    admin/                         # Nav, login form, charts, date filter, links manager, logs table
    ui/                            # Komponen shadcn/ui
  features/
    analytics/queries.ts           # Query RPC get_dashboard_stats & click_logs
    auth/actions.ts                # Server actions logout & verifikasi allowlist
    links/                         # Schema Zod, query publik/admin, server actions CRUD
  lib/
    analytics/utils.ts             # Normalisasi browser/OS/device, deteksi bot, format WIB (date-fns)
    auth/admin.ts                  # Helper allowlist fail-closed & validasi redirect internal
    supabase/                      # client.ts, server.ts, admin.ts, proxy.ts
    env.ts                         # Reader env vars
    types.ts                       # Tipe TypeScript mengikuti skema DB
  proxy.ts                         # Refresh session @supabase/ssr & proteksi route /admin
public/                            # avatar.png, bg.png, favicon.svg, preview.png, 13 ikon SVG
```

## Catatan Anti-Loop Auth

- `src/proxy.ts` hanya me-redirect user **tanpa session** dari `/admin/**` ke `/admin/login`.
- `src/proxy.ts` **tidak** me-redirect `/admin/login` ke `/admin` secara membabi buta hanya karena ada cookie Auth, sehingga akun non-allowlist tidak pernah terjebak redirect loop.
- Validasi allowlist `public.admin_users` dilakukan di server (`/admin/login`, `requireAdmin()`, `checkAdminAccess()`, dan seluruh route `/api/admin/*`).

## Deploy ke Vercel

1. Import repository ke Vercel (framework Next.js terdeteksi otomatis).
2. Atur seluruh environment variable sesuai [.env.example](.env.example).
3. Pastikan `NEXT_PUBLIC_SITE_URL` diisi domain produksi.
4. Tambahkan `<domain-produksi>/auth/callback` di Supabase Auth Redirect URLs.
5. Jalankan deploy. Setiap CRUD admin otomatis memanggil `revalidatePath("/")`.
