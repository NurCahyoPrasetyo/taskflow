# T-18 · Laporan harian

[← Daftar task](README.md) · Aturan selesai: [conventions.md](../03-guides/conventions.md)

**Tujuan**: laporan Done / On Progress / Pending dibuat otomatis.

**Scope**
- Use case `GenerateDailyReport(date, memberId?)` berdasarkan `activity_log` dan status task (aturan di PRD).
- Halaman Laporan: pilih tanggal dan anggota (sesuai permission), pratinjau format seperti list.txt (dikelompokkan per project), tombol **Salin**.
- Pending menampilkan umur ("tertunda 70 hari").

**Selesai bila**: test use case dengan skenario lintas hari; hasil salin identik dengan format list.txt (snapshot test); e2e salin laporan.

**Prompt**: `Kerjakan T-18 (docs/04-tasks/T-18-daily-report.md).`
