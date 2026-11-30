# T-11 · Project, alias & anggota project

[← Daftar task](README.md) · Aturan selesai: [conventions.md](../03-guides/conventions.md)

**Tujuan**: task bisa dikelompokkan per project milik client.

**Scope**
- CRUD project: client, nama, slug, deskripsi, warna, repo/stage/prod URL, status aktif/arsip; soft delete.
- Alias project (dipakai quick add dan import list.txt), unik per workspace.
- Anggota project (untuk role tanpa `project.view_all`).
- Halaman project: header info + tab List/Board (isi menyusul di T-15/T-16) + tab Riwayat.

**Selesai bila**: test alias unik & case-insensitive; e2e buat project dari client; filter akses project member bekerja.

**Prompt**: `Kerjakan T-11 (docs/04-tasks/T-11-project.md).`
