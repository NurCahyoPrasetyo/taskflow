# T-07 · Log aktivitas

[← Daftar task](README.md) · Aturan selesai: [conventions.md](../03-guides/conventions.md)

**Tujuan**: semua perubahan data tercatat dan bisa dilihat.

**Scope**
- Port `ActivityLogger` + `DrizzleActivityLogger`, ditulis dalam transaksi yang sama dengan mutasi.
- Template `summary` per aksi dan helper diff `changes` (tanpa field sensitif).
- Pasang ke semua use case mutasi yang sudah ada (workspace, onboarding) + login/logout lewat hook Better Auth.
- Halaman **Aktivitas**: daftar terbaru dengan filter anggota, entitas, aksi, rentang tanggal; pagination.
- Komponen `HistoryTab` yang bisa dipakai di detail entitas.

**Selesai bila**: test unit diff & summary lulus; test integrasi membuktikan mutasi gagal → log tidak tertulis; e2e: ubah nama workspace → muncul di Aktivitas.

**Prompt**: `Kerjakan T-07 (docs/04-tasks/T-07-activity-log.md).`
