# T-02 · Database Supabase + Drizzle + skema MVP

[← Daftar task](README.md) · Aturan selesai: [conventions.md](../03-guides/conventions.md)

**Tujuan**: semua tabel di erd.md tersedia lewat migrasi Drizzle.

**Scope**
- `infrastructure/db/client.ts` (postgres-js, `prepare: false`) dan `drizzle.config.ts` (pakai `DIRECT_URL`).
- `schema.ts` untuk semua tabel MVP di erd.md (kecuali tabel Better Auth, dibuat di T-03), lengkap dengan constraint dan index.
- Migrasi awal + script seed data contoh (workspace demo, 2 client, 3 project, 10 task).
- Port `TransactionRunner` dan implementasi Drizzle.

**Selesai bila**: `npm run db:migrate` sukses ke project `taskflow-dev`; seed bisa dijalankan ulang tanpa duplikat; test integrasi sederhana (insert & baca task) lulus.

**Prompt**: `Kerjakan T-02 (docs/04-tasks/T-02-database-schema.md).`
