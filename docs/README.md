# Dokumentasi TaskFlow

Web app manajemen task pengganti `list.txt`: task lintas klien dan project, board, kalender, laporan harian otomatis, log aktivitas, dan backup mandiri.

Stack: Next.js + TypeScript di Vercel · Supabase PostgreSQL + Drizzle · Better Auth · Tailwind + shadcn/ui.

## Struktur

```text
docs/
├─ README.md                 ← mulai di sini
├─ 01-product/
│  └─ prd.md                 apa yang dibuat dan kenapa
├─ 02-technical/
│  ├─ architecture.md        aturan kode: lapisan, Atomic Design, pola use case
│  └─ erd.md                 skema database, relasi, index
├─ 03-guides/
│  ├─ conventions.md         Definition of Done, versi, commit, changelog, What's New
│  └─ setup-database.md      Supabase, koneksi, migrasi, backup & restore
├─ 04-tasks/
│  ├─ README.md              status 23 task + prompt
│  └─ T-01-…md … T-23-…md    satu file per task
└─ archive/
   └─ list.txt               log kerja lama (sumber import T-21)
```

## Yang perlu dibaca

| Tujuan | Baca |
| --- | --- |
| Memahami produk | [01-product/prd.md](01-product/prd.md) |
| Menulis kode | [02-technical/architecture.md](02-technical/architecture.md), [02-technical/erd.md](02-technical/erd.md) |
| Menyelesaikan task | [03-guides/conventions.md](03-guides/conventions.md) |
| Setup database lokal/production | [03-guides/setup-database.md](03-guides/setup-database.md) |
| Memilih task berikutnya | [04-tasks/README.md](04-tasks/README.md) |

**Untuk AI yang mengerjakan task**: cukup baca file task (`04-tasks/T-XX-*.md`), `architecture.md`, `erd.md`, dan `conventions.md`. PRD hanya bila butuh konteks produk; `archive/` hanya untuk T-21.

## Aturan folder

- Nama file huruf kecil dengan tanda hubung; folder diberi nomor sesuai urutan baca.
- Dokumen baru masuk ke folder yang sesuai, lalu ditambahkan ke tabel di atas.
- Status task hanya dicatat di `04-tasks/README.md`, tidak di file task.
- Jangan menulis password, token, atau connection string asli di dokumen mana pun.
