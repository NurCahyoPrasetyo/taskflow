# T-10 · Master data Client

[← Daftar task](README.md) · Aturan selesai: [conventions.md](../03-guides/conventions.md)

**Tujuan**: kelola data klien sebagai dasar project dan laporan.

**Scope**
- CRUD client: kode singkat (unik), nama, PIC, email, telepon, warna, catatan, aktif/nonaktif; soft delete.
- Halaman tabel dengan pencarian, filter aktif/nonaktif, form tambah/ubah di panel samping.
- Detail client: daftar project + tab Riwayat.
- Permission `client.manage`.

**Selesai bila**: test use case (kode duplikat ditolak, client dengan project aktif tidak bisa dihapus); e2e tambah → ubah → nonaktifkan; log tercatat.

**Prompt**: `Kerjakan T-10 (docs/04-tasks/T-10-client.md).`
