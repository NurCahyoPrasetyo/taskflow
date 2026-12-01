# Setup Database TaskFlow (Supabase PostgreSQL)

Per 30-11-2026. Database: **Supabase paket Free** (PostgreSQL), dipakai hanya sebagai database. Auth tetap Better Auth, migrasi tetap Drizzle.

## Kenapa Supabase

- Akun Supabase sudah ada, tidak perlu daftar layanan baru.
- PostgreSQL: `ALTER TABLE` fleksibel, migrasi ke depan lebih leluasa daripada SQLite.
- Bisa dipindah ke Postgres lain (Neon, server sendiri) kapan saja karena schema dan migrasi dikelola Drizzle, bukan dashboard Supabase.

Batas paket Free yang perlu diingat:

| Batas | Nilai | Antisipasi |
| --- | --- | --- |
| Ukuran database | 500 MB per project | Cukup untuk puluhan ribu task; lampiran file jangan disimpan di DB |
| Project aktif | 2 | Pakai 1 untuk `taskflow-dev`, 1 untuk `taskflow-prod`, atau dev pakai Supabase lokal (Docker) |
| Pause otomatis | Project di-pause bila sepi aktivitas sekitar seminggu | Pemakaian harian sudah cukup; tambah keep-alive terjadwal untuk jaga-jaga |
| Backup | Backup harian yang bisa diunduh hanya di paket Pro | Backup sendiri dengan `pg_dump` via GitHub Actions (lihat bawah) |

Sumber: [Supabase pricing](https://supabase.com/pricing), [Project pausing](https://supabase.com/kb/faqs/platform/free-project-pausing), [Batas 0,5 GB](https://supabase.com/changelog/33121-relaxing-database-size-limit-on-free-plan-0-5-gb-database-size-per-project).

## Membuat project

1. Masuk ke [supabase.com/dashboard](https://supabase.com/dashboard) → **New project**.
2. Name: `taskflow-prod` (dan nanti `taskflow-dev` bila perlu). Region: **Southeast Asia (Singapore)**.
3. Simpan **Database password** di password manager, bukan di repo atau list.txt.
4. Setelah project jadi, klik **Connect** di atas dashboard untuk melihat connection string.

## Connection string: pakai yang mana

| Kebutuhan | Jenis koneksi | Port | Env var |
| --- | --- | --- | --- |
| Aplikasi di Vercel (serverless) | Transaction pooler | 6543 | `DATABASE_URL` |
| Migrasi drizzle-kit, `pg_dump` dari laptop/GitHub Actions | Session pooler (mendukung IPv4) | 5432 | `DIRECT_URL` |

Direct connection (`db.<ref>.supabase.co`) hanya IPv6 di paket Free, jadi dari jaringan biasa pakai **Session pooler**.

Salin connection string persis dari dialog **Connect** (host pooler bisa `aws-0-...` atau `aws-1-...` tergantung project), lalu ganti `[YOUR-PASSWORD]` dengan database password. Bila password berisi karakter seperti `@`, `#`, `/`, tulis dalam bentuk URL-encoded (`@` menjadi `%40`).

Project URL dan publishable/secret key Supabase **tidak dipakai**: TaskFlow memakai Supabase hanya sebagai PostgreSQL, bukan lewat Supabase API.

## Keamanan Data API Supabase

Supabase otomatis membuka tabel di schema `public` lewat Data API (REST/GraphQL). Publishable key bersifat publik, jadi tanpa pengaman siapa pun bisa membaca dan mengubah tabel, termasuk `session` dan `account`. TaskFlow menutupnya dengan dua lapis:

1. **RLS di setiap tabel** (`.enableRLS()` di `schema.ts`) tanpa policy, sehingga role `anon` dan `authenticated` tidak mendapat baris apa pun. Aplikasi terhubung sebagai role `postgres` yang melewati RLS, jadi tidak terpengaruh. `schema.test.ts` gagal bila ada tabel tanpa RLS.
2. **Hak akses dicabut** untuk `anon` dan `authenticated` di schema `public` (migrasi `0003_revoke_data_api`), termasuk default privileges untuk tabel baru.

Cek setelah migrasi: label merah **UNRESTRICTED** di Table Editor hilang dan Advisor tidak lagi melaporkan "RLS Disabled in Public". Peringatan "Sensitive Columns Exposed" ikut hilang karena tabel tidak lagi bisa diakses lewat API.

Jangan menambah policy RLS atau `GRANT` ke `anon`/`authenticated` kecuali memang ingin memakai Data API.

## Environment variables

`.env.local` (jangan di-commit):

```bash
DATABASE_URL=postgresql://postgres.<ref>:<password>@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres
DIRECT_URL=postgresql://postgres.<ref>:<password>@aws-0-ap-southeast-1.pooler.supabase.com:5432/postgres

BETTER_AUTH_SECRET=<openssl rand -base64 32>
BETTER_AUTH_URL=http://localhost:3000
```

Di Vercel (**Settings → Environment Variables**): isi `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` (URL Vercel). `DIRECT_URL` hanya dibutuhkan di laptop dan GitHub Actions.

Atur region Vercel Functions ke **Singapore (`sin1`)** agar dekat dengan database.

## Koneksi Drizzle

| File | Isi |
| --- | --- |
| `src/infrastructure/db/client.ts` | `createDatabase(url)` (postgres-js, `prepare: false` wajib untuk transaction pooler) dan `getDb()` untuk koneksi aplikasi bersama dari `DATABASE_URL` |
| `drizzle.config.ts` | drizzle-kit memakai `DIRECT_URL`; `.env.local` dimuat otomatis. `db:generate` tidak butuh koneksi |
| `src/infrastructure/db/env.ts` | `requireEnv()`: pesan jelas bila env var belum diisi |
| `src/infrastructure/db/load-local-env.ts` | Memuat `.env.local` untuk script di luar Next.js (drizzle-kit, seed, teardown e2e) |

Better Auth memakai adapter Drizzle dengan `provider: "pg"`.

## Migrasi database

```bash
npm run db:generate -- --name <nama>   # buat file SQL migrasi dari perubahan schema.ts
npm run db:migrate                     # jalankan ke database sesuai DIRECT_URL
npm run db:seed                        # data contoh (hanya dev, aman dijalankan ulang)
npm run test                           # termasuk test integrasi ke DATABASE_URL
```

Seed membuat user `demo@taskflow.local` (tidak bisa login), workspace `demo` beserta role bawaan Owner/Admin/Member dan keanggotaan Owner, 2 client, 3 project, dan 10 task dengan ID tetap, sehingga menjalankan ulang tidak menambah duplikat. Test integrasi berjalan di dalam transaksi yang dibatalkan, jadi aman ke database dev.

Aturan:

- Satu alat migrasi saja: **drizzle-kit**. Jangan ubah tabel lewat Table Editor Supabase atau `supabase migration`, agar schema di kode dan database tidak berbeda.
- File migrasi di `src/infrastructure/db/migrations` selalu di-commit.
- Jangan `drizzle-kit push` ke production; hanya untuk eksperimen di dev.
- Urutan rilis: backup → `migrate` ke dev → cek aplikasi → backup prod → `migrate` ke prod → deploy Vercel.

## Backup dan restore (gratis)

Backup manual (butuh PostgreSQL client 15+ terinstal):

```bash
pg_dump "$DIRECT_URL" --no-owner --no-privileges -Fc -f backup-2026-11-30.dump
```

Restore ke database lain (misal project dev atau Postgres lokal):

```bash
pg_restore --no-owner --no-privileges -d "$TARGET_URL" backup-2026-11-30.dump
```

Rencana otomatis: GitHub Actions terjadwal harian yang menjalankan `pg_dump` dengan `DIRECT_URL` dari GitHub Secrets, lalu menyimpan hasilnya sebagai artifact privat (retensi misal 14 hari). Job yang sama sekaligus berfungsi sebagai keep-alive agar project tidak di-pause. Repo harus privat bila artifact berisi data.
