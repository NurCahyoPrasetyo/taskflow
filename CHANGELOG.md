# Changelog

Semua perubahan penting dicatat di file ini. Format mengikuti [Keep a Changelog](https://keepachangelog.com/id-ID/1.1.0/) dan versi mengikuti [Semantic Versioning](https://semver.org/lang/id/). Aturan pengisian: [docs/03-guides/conventions.md](docs/03-guides/conventions.md#changelogmd-untuk-developer).

## [Belum dirilis]

## [0.2.0] - 2026-11-30

### Ditambahkan

- Skema Drizzle untuk semua tabel MVP di erd.md beserta CHECK constraint, foreign key, dan index; tabel inti `user` Better Auth ikut dibuat karena direferensikan tabel bisnis (T-02).
- Migrasi awal `0000_init.sql` dan `drizzle.config.ts` yang memakai `DIRECT_URL` (T-02).
- Koneksi database `createDatabase`/`getDb` (postgres-js, `prepare: false`) (T-02).
- Port `TransactionRunner` dan implementasi `DrizzleTransactionRunner` berbasis `AsyncLocalStorage`, plus helper `executor()` untuk repository (T-02).
- Konstanta nilai valid di domain: status task, prioritas, status project, member, undangan, data transfer, dan tema (T-02).
- Script `db:seed` (workspace demo, 2 client, 3 project, 10 task; aman dijalankan ulang) dan `db:studio` (T-02).
- Test integrasi database di `tests/integration` (dilewati bila `DATABASE_URL` kosong) (T-02).

### Diubah

- Vitest memuat `.env.local` sehingga test integrasi bisa memakai database dev (T-02).

## [0.1.0] - 2026-11-30

### Ditambahkan

- Kerangka project Next.js 16 (App Router) + TypeScript strict + Tailwind CSS 4 + shadcn/ui (Radix) (T-01).
- Struktur folder Clean Architecture `domain`/`application`/`infrastructure`/`presentation` dan Atomic Design sesuai architecture.md (T-01).
- Aturan ESLint batas lapisan (`eslint-plugin-boundaries` + `no-restricted-imports`) beserta test yang memastikan import terlarang ditolak (T-01).
- Prettier, Vitest + Testing Library, Playwright, dan script npm `dev`, `build`, `lint`, `typecheck`, `test`, `test:e2e`, `db:generate`, `db:migrate` (T-01).
- Error domain dasar `DomainError`, `NotFoundError`, `ForbiddenError` (T-01).
- `src/content/whats-new.ts` dengan tipe `WhatsNewEntry`, `.env.example`, dan halaman awal (T-01).
