# TaskFlow

Web app manajemen task untuk developer dan tim kecil yang memegang banyak klien sekaligus. Terinspirasi Trello dan Asana, dengan tampilan sederhana yang mudah dipakai orang awam.

> **Status:** tahap perencanaan. Dokumentasi lengkap sudah siap; implementasi dimulai dari task T-01 (v0.1.0) menuju rilis v1.0.0.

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

| Bagian | Teknologi |
| --- | --- |
| Framework | Next.js (App Router) + TypeScript |
| Database | Supabase PostgreSQL + Drizzle ORM |
| Auth | Better Auth (email + password) |
| UI | Tailwind CSS + shadcn/ui, Atomic Design |
| Arsitektur | Clean Architecture (domain, application, infrastructure, presentation) |
| Testing | Vitest + Playwright |
| Deploy | Vercel |

## Dokumentasi

Mulai dari [docs/README.md](docs/README.md).

| Dokumen | Isi |
| --- | --- |
| [PRD](docs/01-product/prd.md) | Masalah, tujuan, fitur, prinsip desain |
| [Arsitektur](docs/02-technical/architecture.md) | Lapisan, struktur folder, pola use case |
| [ERD](docs/02-technical/erd.md) | Skema database |
| [Konvensi](docs/03-guides/conventions.md) | Definition of Done, versi, commit, changelog |
| [Setup database](docs/03-guides/setup-database.md) | Supabase, migrasi, backup & restore |
| [Task](docs/04-tasks/README.md) | 23 task MVP dan statusnya |

## Menjalankan secara lokal

Instruksi lengkap akan tersedia setelah T-01 selesai. Gambaran langkahnya:

1. Clone repo dan jalankan `npm install`.
2. Salin `.env.example` menjadi `.env.local`, isi koneksi Supabase dan `BETTER_AUTH_SECRET` (lihat [setup database](docs/03-guides/setup-database.md)).
3. Jalankan `npm run db:migrate`, lalu `npm run dev`.

## Alur pengembangan

Setiap task dikerjakan sesuai [docs/04-tasks](docs/04-tasks/README.md) dan Definition of Done di [konvensi](docs/03-guides/conventions.md): test lulus, versi naik (SemVer), `CHANGELOG.md` dan What's New diperbarui, commit memakai Conventional Commits. Commit dan push dilakukan manual oleh maintainer.

## Lisensi

[MIT](LICENSE) © 2026 Nurcahyo Prasetiyo
