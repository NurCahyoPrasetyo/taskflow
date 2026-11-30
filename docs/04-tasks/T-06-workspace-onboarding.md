# T-06 · Workspace & onboarding

[← Daftar task](README.md) · Aturan selesai: [conventions.md](../03-guides/conventions.md)

**Tujuan**: setiap user bekerja di dalam workspace.

**Scope**
- Use case buat workspace; user pertama menjadi Owner; role bawaan Owner/Admin/Member dibuat otomatis.
- Onboarding 3 langkah setelah daftar: nama workspace → client pertama → project & task pertama (bisa dilewati).
- `RequestContext` berisi `workspaceId`, `memberId`, `roleId`, `permissions`.
- Pengaturan: ubah nama workspace.

**Selesai bila**: user baru diarahkan ke onboarding dan berakhir di Hari Ini; semua query memakai `workspace_id` dari konteks (test use case).

**Prompt**: `Kerjakan T-06 (docs/04-tasks/T-06-workspace-onboarding.md).`
