# Konvensi Kerja TaskFlow

Per 30-11-2026. Setiap task di [daftar task](../04-tasks/README.md) dianggap selesai hanya bila semua langkah **Definition of Done** di bawah terpenuhi.

## Definition of Done (per task)

1. Kode sesuai scope task dan aturan [architecture.md](../02-technical/architecture.md) (lapisan, permission, log aktivitas).
2. Test ditambahkan sesuai task; semua lulus:
   ```bash
   npm run lint && npm run typecheck && npm run test
   ```
   Task dengan UI juga menjalankan `npm run test:e2e` untuk alurnya.
3. Migrasi database (bila ada) dibuat dengan `drizzle-kit generate` dan file SQL-nya dicek.
4. Versi dinaikkan di `package.json` (aturan di bawah).
5. `CHANGELOG.md` ditambah entri versi baru.
6. `src/content/whats-new.ts` ditambah entri bila ada perubahan yang terlihat pengguna.
7. Dokumentasi diperbarui: dokumen di `docs/` yang terdampak + status task di [daftar task](../04-tasks/README.md) menjadi `Selesai` dengan versi dan tanggal.
8. Commit message disiapkan dengan format di bawah. **AI tidak menjalankan commit, tag, atau push**; maintainer yang melakukannya.

## Git: siapa melakukan apa

| Langkah | AI | Maintainer |
| --- | --- | --- |
| Ubah file, test, versi, changelog, docs | ✓ | |
| Usulkan nama branch, commit message, perintah tag | ✓ | |
| `git checkout -b`, `git add`, `git commit`, `git tag`, `git push`, merge | | ✓ |

Contoh perintah maintainer setelah task selesai:

```bash
git checkout -b task/T-07-activity-log
git add -A
git commit -F commit-msg.txt     # atau git commit lalu tempel pesan
git tag v0.7.0
git push -u origin task/T-07-activity-log --tags
```

## Branch

- Satu branch per task: `task/T-07-activity-log`.
- Setelah selesai dan dicek, merge ke `main` (fast-forward atau squash), lalu hapus branch.

## Versi (Semantic Versioning)

Format `MAJOR.MINOR.PATCH`, disimpan di `package.json` dan ditampilkan di footer aplikasi dan halaman What's New.

| Jenis perubahan | Selama MVP (0.x) | Setelah 1.0.0 |
| --- | --- | --- |
| Fitur baru (`feat`) | naik MINOR: 0.4.0 → 0.5.0 | naik MINOR |
| Perbaikan (`fix`), performa, refactor yang terasa | naik PATCH: 0.5.0 → 0.5.1 | naik PATCH |
| Perubahan yang merusak kompatibilitas (format export lama tak terbaca, API berubah) | naik MINOR + catat di changelog | naik MAJOR |
| Hanya dokumentasi/tooling (`docs`, `chore`, `test`) | tidak naik versi; changelog tetap boleh di bagian `Belum dirilis` | sama |

Perintah:

```bash
npm version minor --no-git-tag-version   # atau patch
```

T-01 menetapkan versi awal `0.1.0`. T-23 merilis `1.0.0`.

## Commit message (Conventional Commits)

```text
<type>(<scope>): <ringkasan singkat, bahasa Inggris, huruf kecil, tanpa titik>

<body: apa yang berubah dan kenapa, poin-poin>

Refs: T-XX
Version: X.Y.Z
```

- `type`: `feat`, `fix`, `refactor`, `perf`, `test`, `docs`, `chore`, `build`, `ci`.
- `scope`: modul, misal `task`, `project`, `client`, `auth`, `role`, `activity`, `transfer`, `ui`, `db`.
- Contoh:

```text
feat(activity): record audit log for every mutation

- add activity_log table and DrizzleActivityLogger
- log create/update/delete/status changes inside the same transaction
- add Activity page with member, entity, action and date filters

Refs: T-07
Version: 0.7.0
```

Tag setelah commit (dijalankan maintainer): `git tag v0.7.0`.

## CHANGELOG.md (untuk developer)

Format [Keep a Changelog](https://keepachangelog.com/id-ID/1.1.0/), versi terbaru di atas:

```markdown
## [0.7.0] - 2026-12-10

### Ditambahkan
- Tabel `activity_log` dan pencatatan otomatis semua mutasi (T-07).

### Diubah
- Use case client dan project kini menulis log aktivitas.

### Diperbaiki
- ...

### Keamanan
- ...
```

Kelompok yang dipakai: `Ditambahkan`, `Diubah`, `Diperbaiki`, `Dihapus`, `Keamanan`. Sebutkan ID task di setiap baris.

## What's New (untuk pengguna)

File `src/content/whats-new.ts`, entri terbaru di atas, bahasa awam, fokus manfaat:

```ts
export const whatsNew: WhatsNewEntry[] = [
  {
    version: "0.7.0",
    date: "2026-12-10",
    title: "Riwayat aktivitas",
    items: [
      { type: "baru", text: "Lihat siapa mengubah apa di menu Aktivitas." },
      { type: "peningkatan", text: "Setiap task punya tab Riwayat." },
    ],
  },
];
```

- `type`: `baru`, `peningkatan`, `perbaikan`.
- Maksimal 5 poin per versi, tanpa istilah teknis (bukan "tambah tabel activity_log", tetapi "lihat siapa mengubah apa").
- Task yang tidak terlihat pengguna (tooling, refactor) tidak perlu entri What's New.

## Dokumentasi

| Perubahan | Dokumen yang diperbarui |
| --- | --- |
| Tabel/kolom/index baru | [erd.md](../02-technical/erd.md) |
| Pola, lapisan, folder baru | [architecture.md](../02-technical/architecture.md) |
| Fitur atau keputusan produk berubah | [prd.md](../01-product/prd.md) |
| Env var, setup, backup | [setup-database.md](setup-database.md), `README.md` root |
| Status task | [daftar task](../04-tasks/README.md) |

## Keamanan dokumen dan repo

- Repo ini **publik**. Jangan menulis password, token, atau connection string asli di file mana pun yang di-commit.
- `docs/archive/list.txt` berisi nama klien dan credential, sehingga masuk `.gitignore` dan tidak pernah di-push.
- `.env*` selain `.env.example` masuk `.gitignore`.
