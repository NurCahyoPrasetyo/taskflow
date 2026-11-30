# T-03 · Autentikasi Better Auth

[← Daftar task](README.md) · Aturan selesai: [conventions.md](../03-guides/conventions.md)

**Tujuan**: pengguna bisa daftar, masuk, dan keluar; semua halaman aplikasi terlindungi.

**Scope**
- Better Auth email + password dengan adapter Drizzle (`provider: "pg"`), tabel user/session/account/verification lewat migrasi.
- Halaman Masuk dan Daftar (bahasa awam, validasi jelas), tombol Keluar.
- Middleware/guard untuk grup `(app)`; redirect ke login.
- Tabel `user_preference` dibuat otomatis saat user baru.
- Helper `getRequestContext()` (user + sesi) untuk server action.

**Selesai bila**: e2e daftar → masuk → keluar lulus; halaman `(app)` tanpa sesi diarahkan ke login; password salah menampilkan pesan ramah.

**Prompt**: `Kerjakan T-03 (docs/04-tasks/T-03-auth.md).`
