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

```ts
// src/infrastructure/db/client.ts
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

// prepare: false wajib untuk transaction pooler Supabase
const client = postgres(process.env.DATABASE_URL!, { prepare: false });
export const db = drizzle({ client });
```

```ts
// drizzle.config.ts
import { defineConfig } from "drizzle-kit";

export default defineConfig({
  schema: "./src/infrastructure/db/schema.ts",
  out: "./src/infrastructure/db/migrations",
  dialect: "postgresql",
  dbCredentials: { url: process.env.DIRECT_URL! },
});
```

Better Auth memakai adapter Drizzle dengan `provider: "pg"`.

## Migrasi database

```bash
npx drizzle-kit generate   # buat file SQL migrasi dari perubahan schema.ts
npx drizzle-kit migrate    # jalankan ke database sesuai DIRECT_URL
```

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
