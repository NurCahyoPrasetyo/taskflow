# TaskFlow

Web app manajemen task untuk developer dan tim kecil yang memegang banyak klien sekaligus. Terinspirasi Trello dan Asana, dengan tampilan sederhana yang mudah dipakai orang awam.

> **Status:** tahap pengembangan (v0.3.1). Kerangka project, skema database, dan login sudah siap; fitur dibangun bertahap sesuai [daftar task](docs/04-tasks/README.md) menuju rilis v1.0.0.

## Kenapa TaskFlow

Menggantikan catatan harian di file teks yang setiap hari harus menyalin ulang task tertunda. Di TaskFlow, task dibuat sekali dan statusnya berubah sampai selesai, lalu laporan harian **Done / On Progress / Pending** dibuat otomatis.

## Fitur MVP

- **Hari Ini**: tugas yang sedang dikerjakan, tertunda, dan jatuh tempo dalam satu halaman.
- **Board kanban, List, dan Kalender** per project atau gabungan.
- **Tambah task cepat** dengan satu baris teks.
- **Master data Client** dan **Project** dengan alias.
- **Laporan harian** siap salin.
- **Role & permission** yang bisa diatur Admin, undangan anggota lewat link.
- **Log aktivitas**: siapa mengubah apa dan kapan, untuk semua data.
- **What's New** di dalam aplikasi + `CHANGELOG.md`.
- **Export & import data** ke JSON untuk backup mandiri, plus backup harian otomatis.

## Tech stack

| Bagian     | Teknologi                                                              |
| ---------- | ---------------------------------------------------------------------- |
| Framework  | Next.js (App Router) + TypeScript                                      |
| Database   | Supabase PostgreSQL + Drizzle ORM                                      |
| Auth       | Better Auth (email + password)                                         |
| UI         | Tailwind CSS + shadcn/ui, Atomic Design                                |
| Arsitektur | Clean Architecture (domain, application, infrastructure, presentation) |
| Testing    | Vitest + Playwright                                                    |
| Deploy     | Vercel                                                                 |

## Dokumentasi

Mulai dari [docs/README.md](docs/README.md).

| Dokumen                                            | Isi                                          |
| -------------------------------------------------- | -------------------------------------------- |
| [PRD](docs/01-product/prd.md)                      | Masalah, tujuan, fitur, prinsip desain       |
| [Arsitektur](docs/02-technical/architecture.md)    | Lapisan, struktur folder, pola use case      |
| [ERD](docs/02-technical/erd.md)                    | Skema database                               |
| [Konvensi](docs/03-guides/conventions.md)          | Definition of Done, versi, commit, changelog |
| [Setup database](docs/03-guides/setup-database.md) | Supabase, migrasi, backup & restore          |
| [Task](docs/04-tasks/README.md)                    | 23 task MVP dan statusnya                    |

## Menjalankan secara lokal

Butuh Node.js 22 atau lebih baru.

```bash
npm install
cp .env.example .env.local      # isi koneksi Supabase dan BETTER_AUTH_SECRET
npm run db:migrate              # buat tabel di database
npm run db:seed                 # opsional: data contoh untuk dev
npm run dev                     # buka http://localhost:3000
```

Panduan koneksi database dan env var ada di [setup database](docs/03-guides/setup-database.md).

Sebelum menjalankan e2e pertama kali, pasang browser Playwright: `npx playwright install chromium`. E2E login/daftar memakai database dev dari `.env.local`; user buatan test (`@e2e.taskflow.test`) beserta workspace miliknya dihapus otomatis setelah test selesai.

### Script npm

| Script                                       | Kegunaan                                                        |
| -------------------------------------------- | --------------------------------------------------------------- |
| `npm run dev`                                | Server pengembangan                                             |
| `npm run build` / `npm run start`            | Build dan jalankan versi production                             |
| `npm run lint`                               | ESLint, termasuk aturan batas lapisan Clean Architecture        |
| `npm run typecheck`                          | Generate tipe route Next.js lalu `tsc --noEmit`                 |
| `npm run test` / `npm run test:watch`        | Unit + integrasi Vitest (integrasi butuh `DATABASE_URL`)        |
| `npm run test:e2e`                           | E2E Playwright (`tests/e2e`), otomatis menyalakan `npm run dev` |
| `npm run format` / `npm run format:check`    | Prettier                                                        |
| `npm run db:generate` / `npm run db:migrate` | drizzle-kit: buat file migrasi / jalankan ke `DIRECT_URL`       |
| `npm run db:seed`                            | Data contoh dev (aman dijalankan ulang)                         |
| `npm run db:studio`                          | Drizzle Studio untuk melihat isi database                       |

Cek lengkap sebelum menyerahkan task:

```bash
npm run lint && npm run typecheck && npm run test && npm run test:e2e
```

### Struktur kode

Folder `src/` mengikuti [arsitektur](docs/02-technical/architecture.md): `domain`, `application`, `infrastructure`, `presentation` (komponen Atomic Design di `presentation/components`), `app` (route Next.js), `content` (isi What's New), dan `lib`. Komponen shadcn/ui ditambahkan dengan `npx shadcn add <nama>` dan otomatis masuk ke `src/presentation/components/atoms`.

## Alur pengembangan

Setiap task dikerjakan sesuai [docs/04-tasks](docs/04-tasks/README.md) dan Definition of Done di [konvensi](docs/03-guides/conventions.md): test lulus, versi naik (SemVer), `CHANGELOG.md` dan What's New diperbarui, commit memakai Conventional Commits. Commit dan push dilakukan manual oleh maintainer.

## Lisensi

[MIT](LICENSE) © 2026 Nurcahyo Prasetiyo
