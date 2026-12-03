# Task MVP TaskFlow

Per 30-11-2026. MVP dipecah menjadi 23 task berurutan, dari `v0.1.0` sampai rilis `v1.0.0`. Satu task = satu file; tabel ini satu-satunya tempat status task.

## Status

| ID | Task | Bergantung | Versi target | Status |
| --- | --- | --- | --- | --- |
| [T-01](T-01-setup-project.md) | Setup project & tooling | — | 0.1.0 | Selesai (v0.1.0, 30-11-2026) |
| [T-02](T-02-database-schema.md) | Database Supabase + Drizzle + skema MVP | T-01 | 0.2.0 | Selesai (v0.2.0, 30-11-2026) |
| [T-03](T-03-auth.md) | Autentikasi Better Auth | T-02 | 0.3.0 | Selesai (v0.3.0, 30-11-2026) |
| [T-04](T-04-design-system-app-shell.md) | Design system & app shell (Atomic Design) | T-03 | 0.4.0 | Selesai (v0.4.0, 30-11-2026) |
| [T-05](T-05-whats-new.md) | What's New & changelog di aplikasi | T-04 | 0.5.0 | Selesai (v0.5.0, 30-11-2026) |
| [T-06](T-06-workspace-onboarding.md) | Workspace & onboarding | T-05 | 0.6.0 | Selesai (v0.6.0, 30-11-2026) |
| [T-07](T-07-activity-log.md) | Log aktivitas (audit log) | T-06 | 0.7.0 | Selesai (v0.7.0, 01-12-2026) |
| [T-08](T-08-role-permission.md) | Role & permission | T-07 | 0.8.0 | Selesai (v0.8.0, 01-12-2026) |
| [T-09](T-09-member-invitation.md) | Anggota & undangan | T-08 | 0.9.0 | Selesai (v0.9.0, 01-12-2026) |
| [T-10](T-10-client.md) | Master data Client | T-08 | 0.10.0 | Selesai (v0.10.0, 01-12-2026) |
| [T-11](T-11-project.md) | Project, alias & anggota project | T-10 | 0.11.0 | Selesai (v0.11.0, 01-12-2026) |
| [T-12](T-12-task-core.md) | Task inti: CRUD, status, checklist, label | T-11 | 0.12.0 | Selesai (v0.12.0, 01-12-2026) |
| [T-13](T-13-quick-add.md) | Quick add | T-12 | 0.13.0 | Selesai (v0.13.0, 03-12-2026) |
| [T-14](T-14-today.md) | Halaman Hari Ini | T-12 | 0.14.0 | Belum |
| [T-15](T-15-list-filter-search.md) | List view, filter & pencarian global | T-12 | 0.15.0 | Belum |
| [T-16](T-16-board.md) | Board kanban | T-12 | 0.16.0 | Belum |
| [T-17](T-17-calendar.md) | Kalender | T-12 | 0.17.0 | Belum |
| [T-18](T-18-daily-report.md) | Laporan harian | T-07, T-12 | 0.18.0 | Belum |
| [T-19](T-19-export-data.md) | Export data | T-12 | 0.19.0 | Belum |
| [T-20](T-20-import-data.md) | Import data (pemulihan) | T-19 | 0.20.0 | Belum |
| [T-21](T-21-import-list-txt.md) | Import list.txt | T-20 | 0.21.0 | Belum |
| [T-22](T-22-backup-github-actions.md) | Backup otomatis & keep-alive (GitHub Actions) | T-02 | tetap (`ci`, tanpa naik versi) | Belum |
| [T-23](T-23-release-1-0-0.md) | Hardening & rilis 1.0.0 | semua | 1.0.0 | Belum |

Status: `Belum` → `Dikerjakan` → `Selesai (vX.Y.Z, dd-mm-yyyy)`.

## Prompt untuk menjalankan task

Dengan `CLAUDE.md` di root repo, cukup:

```text
Kerjakan T-XX.
```

Versi lengkap (bila memakai AI lain atau tanpa CLAUDE.md), ganti `T-XX`:

```text
Kerjakan task T-XX.

1. Baca file docs/04-tasks/T-XX-*.md, lalu acuannya: docs/02-technical/architecture.md,
   docs/02-technical/erd.md, docs/03-guides/conventions.md. Buka docs/01-product/prd.md
   hanya bila perlu konteks produk. Pastikan dependensi task sudah Selesai di
   docs/04-tasks/README.md.
2. Ubah status T-XX di docs/04-tasks/README.md menjadi "Dikerjakan".
   JANGAN menjalankan git commit, tag, push, merge, atau membuat branch; itu dilakukan maintainer.
3. Tampilkan rencana singkat: file yang dibuat/diubah, migrasi, dan test. Lanjutkan tanpa
   menunggu kecuali ada keputusan produk yang belum ada di PRD.
4. Implementasikan sesuai Scope dan aturan arsitektur (lapisan, permission di use case,
   log aktivitas untuk setiap mutasi, teks UI bahasa awam).
5. Tulis test sesuai "Selesai bila", lalu jalankan:
   npm run lint && npm run typecheck && npm run test   (dan npm run test:e2e bila ada UI)
   Perbaiki sampai lulus. Laporkan jujur bila ada yang gagal.
6. Definition of Done (docs/03-guides/conventions.md):
   - naikkan versi di package.json
   - tambah entri CHANGELOG.md
   - tambah entri src/content/whats-new.ts (bila terlihat pengguna)
   - perbarui docs yang terdampak dan status T-XX menjadi "Selesai (vX.Y.Z, dd-mm-yyyy)"
7. Akhiri dengan ringkasan: apa yang dibuat, hasil test, versi baru, dan hal yang perlu
   saya cek manual. Lalu berikan blok siap salin berisi: nama branch task/T-XX-<slug>,
   commit message Conventional Commits (Refs: T-XX, Version: X.Y.Z), dan perintah tag vX.Y.Z.
   Saya yang akan commit dan push sendiri.
8. Tutup dengan bagian "Task berikutnya": task pertama berstatus "Belum" di
   docs/04-tasks/README.md yang dependensinya Selesai, persiapan yang harus saya lakukan
   sebelum mulai (akun, env var, data), dan prompt siap salin "Kerjakan T-XX."
```
