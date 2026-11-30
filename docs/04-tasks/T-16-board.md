# T-16 · Board kanban

[← Daftar task](README.md) · Aturan selesai: [conventions.md](../03-guides/conventions.md)

**Tujuan**: tampilan Trello per status.

**Scope**
- Kolom per status, kartu (judul, prioritas, due date, label, avatar, progres checklist).
- Drag & drop (dnd-kit) antar kolom dan urutan dalam kolom (`position`), optimistic update + rollback bila gagal.
- Board per project dan board gabungan dengan filter client.

**Selesai bila**: e2e drag kartu ke Selesai → status berubah dan tercatat di log; urutan bertahan setelah reload.

**Prompt**: `Kerjakan T-16 (docs/04-tasks/T-16-board.md).`
