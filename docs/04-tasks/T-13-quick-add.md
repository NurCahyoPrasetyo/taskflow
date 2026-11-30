# T-13 · Quick add

[← Daftar task](README.md) · Aturan selesai: [conventions.md](../03-guides/conventions.md)

**Tujuan**: menambah task secepat mengetik di list.txt.

**Scope**
- Parser di domain: `<kode client/alias project> <judul> !p0-4 #label @dd-mm atau @besok`.
- Input quick add dengan pratinjau chip (project, prioritas, label, tanggal) sebelum disimpan; shortcut `N`.
- Bila project tidak dikenali, tampilkan pilihan project (pengguna awam tidak wajib tahu sintaks).

**Selesai bila**: test unit parser mencakup minimal 15 contoh (termasuk teks tanpa sintaks); e2e tambah task lewat quick add < 3 interaksi.

**Prompt**: `Kerjakan T-13 (docs/04-tasks/T-13-quick-add.md).`
