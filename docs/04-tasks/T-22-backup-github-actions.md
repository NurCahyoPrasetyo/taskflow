# T-22 · Backup otomatis & keep-alive

[← Daftar task](README.md) · Aturan selesai: [conventions.md](../03-guides/conventions.md)

**Tujuan**: backup harian tanpa server sendiri, sekaligus mencegah Supabase pause.

**Scope**
- GitHub Actions terjadwal harian: `pg_dump` dengan `DIRECT_URL` dari GitHub Secrets → artifact privat retensi 14 hari.
- Langkah restore didokumentasikan dan diuji ke `taskflow-dev`.
- Perbarui setup-database.md.

**Selesai bila**: workflow sukses dijalankan manual (`workflow_dispatch`); restore uji ke dev berhasil; tidak ada secret di log.

**Prompt**: `Kerjakan T-22 (docs/04-tasks/T-22-backup-github-actions.md).`
