# T-23 · Hardening & rilis 1.0.0

[← Daftar task](README.md) · Aturan selesai: [conventions.md](../03-guides/conventions.md)

**Tujuan**: MVP siap dipakai harian di Vercel.

**Scope**
- E2E alur lengkap: daftar → onboarding → client → project → task → board → laporan → export/import.
- Audit aksesibilitas (keyboard, kontras), performa (Hari Ini & Board < 1 detik untuk 2.000 task), header keamanan, rate limit login.
- Deploy production: Vercel (region `sin1`) + Supabase `taskflow-prod`, migrasi prod, env var lengkap.
- Versi `1.0.0`, What's New "TaskFlow 1.0", changelog lengkap, README final.

**Selesai bila**: semua test lulus di CI; aplikasi production bisa diakses; export production berhasil diunduh; metrik keberhasilan di PRD mulai bisa diukur.

**Prompt**: `Kerjakan T-23 (docs/04-tasks/T-23-release-1-0-0.md).`
