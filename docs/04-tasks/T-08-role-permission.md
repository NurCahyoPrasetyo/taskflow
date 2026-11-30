# T-08 · Role & permission

[← Daftar task](README.md) · Aturan selesai: [conventions.md](../03-guides/conventions.md)

**Tujuan**: akses diatur lewat permission yang bisa diubah Admin.

**Scope**
- Daftar kode permission di domain (lihat PRD bagian Role & permission) + default role bawaan.
- `ctx.require()` dan filter `project.view_all` / `project_member`.
- Halaman Pengaturan → Role: tabel centang permission per role, buat/ubah/hapus role custom; Owner tidak bisa diubah; role yang masih dipakai tidak bisa dihapus.
- Semua perubahan role tercatat di log aktivitas.

**Selesai bila**: test unit permission untuk setiap role bawaan; e2e: matikan `project.view_all` untuk Member → Member hanya melihat project tempat ia ditugaskan.

**Prompt**: `Kerjakan T-08 (docs/04-tasks/T-08-role-permission.md).`
