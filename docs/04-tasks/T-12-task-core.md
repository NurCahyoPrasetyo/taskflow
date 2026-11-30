# T-12 · Task inti

[← Daftar task](README.md) · Aturan selesai: [conventions.md](../03-guides/conventions.md)

**Tujuan**: inti aplikasi: task yang hidup sampai selesai.

**Scope**
- Entity Task + aturan transisi status (Belum mulai, Dikerjakan, Tertahan, Selesai, Dibatalkan); set `started_at`/`completed_at` otomatis.
- CRUD task, prioritas P0–P4, due date, assignee, deskripsi markdown, checklist (tambah/centang/urutkan), label (kelola label di Pengaturan).
- Panel detail task (samping) dengan tab Riwayat.
- Indikator "tertunda X hari" dan "terlambat".
- Hapus = soft delete dengan toast Urungkan.

**Selesai bila**: test unit transisi status & indikator; test use case permission `task.delete_any`; e2e buat → ubah status → selesai → urungkan hapus; setiap perubahan status tercatat `status_changed`.

**Prompt**: `Kerjakan T-12 (docs/04-tasks/T-12-task-core.md).`
