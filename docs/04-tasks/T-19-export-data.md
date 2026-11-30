# T-19 · Export data

[← Daftar task](README.md) · Aturan selesai: [conventions.md](../03-guides/conventions.md)

**Tujuan**: backup mandiri seluruh data workspace.

**Scope**
- Skema Zod format export (`format_version` 1) di application, dipakai bersama importer.
- Route Handler streaming `GET /api/export` → file `taskflow-<workspace>-<yyyy-mm-dd>.json`.
- Halaman Pengaturan → Data: tombol Export + riwayat `data_transfer`.
- Permission `data.transfer`; tercatat di log aktivitas.

**Selesai bila**: test integrasi export dataset seed lolos validasi skema; export > 5 MB berhasil (dataset sintetis); data akun (password/sesi) tidak ada di file.

**Prompt**: `Kerjakan T-19 (docs/04-tasks/T-19-export-data.md).`
