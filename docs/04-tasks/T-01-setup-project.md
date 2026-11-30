# T-01 · Setup project & tooling

[← Daftar task](README.md) · Aturan selesai: [conventions.md](../03-guides/conventions.md)

**Tujuan**: kerangka project siap dipakai semua task berikutnya.

**Scope**
- Next.js (App Router) + TypeScript strict + Tailwind + shadcn/ui.
- ESLint (termasuk aturan batas lapisan), Prettier, Vitest, Playwright.
- Script npm: `dev`, `build`, `lint`, `typecheck`, `test`, `test:e2e`, `db:generate`, `db:migrate`.
- Struktur folder sesuai architecture.md (folder kosong diberi `.gitkeep`).
- `CHANGELOG.md`, `src/content/whats-new.ts` (+ tipe `WhatsNewEntry`), `.env.example`, `.gitignore`, `README.md` root (cara setup & menjalankan).
- Versi `0.1.0` di `package.json`.

**Selesai bila**: `npm run dev` menampilkan halaman awal; lint, typecheck, test contoh, dan e2e contoh lulus; import dari `domain` ke `infrastructure` ditolak ESLint.

**Prompt**: `Kerjakan T-01 (docs/04-tasks/T-01-setup-project.md).`
