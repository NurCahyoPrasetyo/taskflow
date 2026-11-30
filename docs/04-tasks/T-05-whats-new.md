# T-05 · What's New & changelog di aplikasi

[← Daftar task](README.md) · Aturan selesai: [conventions.md](../03-guides/conventions.md)

**Tujuan**: pengguna melihat perubahan setiap versi di dalam aplikasi.

**Scope**
- Halaman `/whats-new` dari `src/content/whats-new.ts`, dikelompokkan per versi dengan label Baru/Peningkatan/Perbaikan.
- Badge titik di menu bila versi terbaru > `user_preference.last_seen_version`; membuka halaman menandai sudah dibaca.
- Isi What's New sudah memuat entri versi 0.1.0–0.5.0.

**Selesai bila**: badge muncul untuk user yang belum membuka versi terbaru dan hilang setelah dibuka (e2e); test unit perbandingan versi lulus.

**Prompt**: `Kerjakan T-05 (docs/04-tasks/T-05-whats-new.md).`
