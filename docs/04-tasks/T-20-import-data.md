# T-20 · Import data (pemulihan)

[← Daftar task](README.md) · Aturan selesai: [conventions.md](../03-guides/conventions.md)

**Tujuan**: memulihkan data dari file export.

**Scope**
- Unggah file → baca & validasi di browser → pratinjau jumlah per jenis data dan peringatan.
- Pulihkan ke **workspace baru**, dikirim bertahap per jenis data dan per batch 500 baris; progress bar; bisa dilanjutkan bila terputus.
- Pemetaan anggota lewat email; anggota yang belum punya akun dibuatkan undangan.
- Tercatat di `data_transfer` dan log aktivitas.

**Selesai bila**: test bolak-balik: seed → export → import ke workspace baru → isi identik (kecuali ID workspace); file rusak/versi tak dikenal ditolak dengan pesan jelas.

**Prompt**: `Kerjakan T-20 (docs/04-tasks/T-20-import-data.md).`
