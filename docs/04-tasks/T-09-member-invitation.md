# T-09 · Anggota & undangan

[← Daftar task](README.md) · Aturan selesai: [conventions.md](../03-guides/conventions.md)

**Tujuan**: Admin bisa mengajak orang lain ke workspace.

**Scope**
- Undang lewat email + pilih role → menghasilkan **link undangan** yang bisa disalin (pengiriman email menyusul; tanpa layanan email berbayar).
- Halaman terima undangan `/invite/[token]` (daftar atau masuk lalu bergabung); token disimpan sebagai hash, kedaluwarsa 7 hari.
- Daftar anggota: ubah role, nonaktifkan, batalkan undangan.
- Tidak boleh menonaktifkan Owner terakhir.

**Selesai bila**: e2e undang → buka link di sesi lain → bergabung dengan role yang benar; token kedaluwarsa ditolak; semua aksi tercatat di log.

**Prompt**: `Kerjakan T-09 (docs/04-tasks/T-09-member-invitation.md).`
