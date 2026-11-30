# TaskFlow

Web app manajemen task (Next.js + TypeScript, Supabase PostgreSQL + Drizzle, Better Auth, Tailwind + shadcn/ui), deploy ke Vercel. Peta dokumentasi: `docs/README.md`.

## Dokumen acuan

- `docs/02-technical/architecture.md`: lapisan domain/application/infrastructure/presentation, Atomic Design, pola use case.
- `docs/02-technical/erd.md`: skema database.
- `docs/03-guides/conventions.md`: Definition of Done, versi, commit, CHANGELOG, What's New.
- `docs/04-tasks/README.md`: status dan urutan task; detail tiap task di `docs/04-tasks/T-XX-*.md`.
- `docs/01-product/prd.md`: baca hanya bila butuh konteks produk.
- `AGENTS.md`: project memakai Next.js 16; cek panduan di `node_modules/next/dist/docs/` sebelum menulis kode Next.js.

## Aturan utama

- Dependensi hanya ke dalam: `domain` tidak mengimpor Next.js, React, Drizzle, Better Auth, atau Zod.
- Setiap use case yang mengubah data: cek permission dengan `ctx.require()` dan tulis log aktivitas di transaksi yang sama.
- Atoms dan molecules tidak memanggil server action; data lewat props.
- Teks UI dalam Bahasa Indonesia sehari-hari, tanpa istilah teknis.
- Migrasi hanya lewat `drizzle-kit generate` + `migrate`; jangan `push` ke production dan jangan ubah tabel lewat dashboard Supabase.
- Jangan menulis password, token, atau connection string asli ke file yang di-commit.

## Git: hanya maintainer yang commit dan push

- **Jangan** menjalankan `git commit`, `git tag`, `git push`, `git merge`, `git rebase`, `git reset`, atau perintah git lain yang mengubah riwayat/remote. Perintah baca seperti `git status`, `git diff`, `git log` boleh.
- Tugas AI: menyiapkan perubahan file, lalu **memberikan commit message** (dan nama branch serta perintah tag yang disarankan) di akhir jawaban. Maintainer yang menjalankan commit, tag, dan push sendiri.
- Jangan pernah menambahkan `docs/archive/list.txt`, `.env*`, atau file backup ke git; repo ini publik.

## Saat diminta "Kerjakan T-XX"

1. Baca `docs/04-tasks/T-XX-*.md` dan dokumen acuan di atas; pastikan dependensinya sudah Selesai.
2. Ubah status di `docs/04-tasks/README.md` menjadi Dikerjakan.
3. Implementasi + test, lalu jalankan `npm run lint && npm run typecheck && npm run test` (dan `npm run test:e2e` bila ada UI) sampai lulus.
4. Definition of Done: naikkan versi, tambah `CHANGELOG.md` dan `src/content/whats-new.ts`, perbarui docs terdampak dan status task menjadi `Selesai (vX.Y.Z, dd-mm-yyyy)`.
5. Jangan commit/tag/push. Akhiri dengan: ringkasan yang dibuat, hasil test, versi baru, hal yang perlu dicek manual, lalu blok siap salin berisi nama branch, commit message Conventional Commits (dengan `Refs: T-XX` dan `Version: X.Y.Z`), dan perintah tag `vX.Y.Z`.
6. Tutup dengan bagian **Task berikutnya**: task pertama berstatus `Belum` di `docs/04-tasks/README.md` yang semua dependensinya Selesai (sebutkan bila dependensinya baru Selesai setelah commit ini di-merge), persiapan yang harus dilakukan maintainer sebelum mulai (akun, env var, data), lalu blok siap salin berisi prompt `Kerjakan T-XX.`
