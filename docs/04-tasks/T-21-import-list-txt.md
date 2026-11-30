# T-21 · Import list.txt

[← Daftar task](README.md) · Aturan selesai: [conventions.md](../03-guides/conventions.md)

**Tujuan**: riwayat kerja sejak Juli 2026 tidak hilang.

**Scope**
- Parser di infrastructure untuk dua format: format lama (`##Project`, tag `[Done]`, `[Pendding - P3]`, `[Drop]`) dan format baru (`#dd-mm-yyyy` + Done/On Progress/Pending).
- Pencocokan nama project lewat alias; nama tak dikenal ditampilkan untuk dipetakan manual.
- Task yang muncul berulang di Pending digabung menjadi satu task dengan tanggal pertama muncul sebagai `created_at`.
- Pratinjau sebelum simpan; opsi "hanya task aktif" atau "semua riwayat".
- Baris yang terlihat seperti credential (password, token) dilewati dan dilaporkan.

**Selesai bila**: test parser memakai potongan list.txt asli yang sudah dibersihkan dari credential; TrophyDry Pending menjadi satu task, bukan puluhan.

**Prompt**: `Kerjakan T-21 (docs/04-tasks/T-21-import-list-txt.md).`
