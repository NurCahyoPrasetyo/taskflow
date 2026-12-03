# Arsitektur TaskFlow

Per 03-12-2026. Clean Architecture untuk logika, Atomic Design untuk UI. Ringkasan stack ada di [prd.md](../01-product/prd.md#tech-stack--arsitektur); dokumen ini menjelaskan aturan yang dipakai saat menulis kode.

## Lapisan dan arah dependensi

```mermaid
flowchart LR
    P[presentation<br/>app routes, server actions, components] --> A[application<br/>use cases, ports]
    A --> D[domain<br/>entities, value objects, rules]
    I[infrastructure<br/>Drizzle, Better Auth, exporter] --> A
    I --> D
```

| Lapisan | Boleh import | Tidak boleh import |
| --- | --- | --- |
| `domain` | tidak ada (TypeScript murni) | Next.js, React, Drizzle, Better Auth, Zod |
| `application` | `domain`, Zod | Next.js, React, Drizzle, Better Auth |
| `infrastructure` | `domain`, `application`, Drizzle, Better Auth, library luar | `presentation` |
| `presentation` | `application` (lewat container), `domain` untuk tipe | `infrastructure` langsung (kecuali `lib/container`) |

Aturan ini dicek oleh `npm run lint` (konfigurasi di `eslint.config.mjs`):

- `boundaries/dependencies` (eslint-plugin-boundaries) menolak import antar-folder `src/*` yang tidak diizinkan tabel di atas, baik lewat alias `@/` maupun path relatif. Rule ini hanya menilai import yang file tujuannya ada.
- `no-restricted-imports` per lapisan menolak library luar (Next.js, React, Drizzle, Better Auth, Zod di domain) dan alias `@/<lapisan>` yang terlarang, termasuk yang filenya belum ada.
- `tests/architecture/layer-boundaries.test.ts` memastikan kedua aturan tetap aktif.

`app/` diperlakukan sama dengan `presentation`; `lib/` (container) satu-satunya tempat di luar infrastructure yang boleh import infrastructure. `content/` (isi What's New) hanya boleh import `domain` dan sesamanya.

## Struktur folder

```text
src/
├─ app/                          # Next.js App Router (tipis)
│  ├─ (auth)/login, register
│  ├─ (invite)/invite/[token]     # terima undangan; terpisah dari (auth) agar user yang masuk tidak dialihkan
│  ├─ (onboarding)/onboarding, onboarding/client, onboarding/project
│  ├─ (app)/today, projects, projects/[slug], board, calendar, reports,
│  │       clients, clients/[id], activity, whats-new, settings/(members|roles|labels|data)
│  └─ api/auth/[...all]/route.ts # Better Auth handler
│  └─ api/export/route.ts        # streaming export
├─ domain/
│  ├─ entities/                  # task.ts, project.ts, client.ts, member.ts, invitation.ts, role.ts, activity.ts
│  ├─ value-objects/             # task-status.ts, priority.ts, permission.ts, quick-add.ts
│  ├─ errors/                    # DomainError, NotFoundError, ForbiddenError, ConflictError
│  └─ repositories/              # interface: TaskRepository, ActivityLogRepository, ...
├─ application/
│  ├─ context/                   # UserContext (user + sesi), RequestContext (+ workspace & permission)
│  ├─ ports/                     # AuthService, ActivityLogger, Clock, InvitationTokens, TransactionRunner
│  ├─ use-cases/<modul>/         # create-task.ts, whats-new/mark-whats-new-seen.ts, ...
│  ├─ testing/                   # repository palsu di memori untuk test use case
│  └─ dto/                       # skema Zod input/output
├─ infrastructure/
│  ├─ db/                        # schema.ts, client.ts, drizzle-transaction-runner.ts, seed.ts, migrations/
│  ├─ repositories/              # drizzle-*.ts (drizzle-user-preference-repository.ts, ...)
│  ├─ activity/                  # drizzle-activity-logger.ts, drizzle-activity-log-repository.ts, session-activity.ts
│  ├─ auth/                      # better-auth.ts, better-auth-service.ts, auth-error.ts, session-cookie.ts, invitation-tokens.ts
│  └─ transfer/                  # exporter.ts, importer.ts, list-txt-parser.ts
├─ presentation/
│  ├─ actions/                   # server actions per modul
│  ├─ errors/                    # pemetaan error domain → pesan bahasa awam
│  ├─ hooks/                     # use-undo-toast.ts, ...
│  ├─ providers/                 # app-providers.tsx (tema + Toaster), dipasang di root layout
│  └─ components/
│     ├─ atoms/  molecules/  organisms/  templates/
├─ content/
│  └─ whats-new.ts               # isi halaman What's New
├─ proxy.ts                      # cek cookie sesi (optimistis), redirect ke /login
└─ lib/
   ├─ container.ts               # wiring use case + repository + AuthService
   ├─ request-context.ts         # getUserContext() / getRequestContext() untuk halaman dan server action
   ├─ routes.ts                  # path publik, redirect aman setelah login
   └─ utils/                     # cn() dan helper umum
tests/
├─ architecture/                 # test aturan lapisan ESLint
├─ integration/                  # test dengan database dev (dilewati bila DATABASE_URL kosong)
└─ e2e/                          # Playwright
```

## Pola use case

Setiap aksi yang mengubah data melewati use case dengan urutan yang sama:

1. Validasi input dengan Zod.
2. Ambil konteks: user, workspace, permission (`ctx`).
3. Cek permission → lempar `ForbiddenError` bila tidak boleh.
4. Jalankan aturan domain.
5. Simpan lewat repository **dan** tulis log aktivitas di dalam satu transaksi.
6. Kembalikan DTO.

```ts
// src/application/use-cases/task/change-task-status.ts (gambaran)
export class ChangeTaskStatus {
  constructor(
    private tasks: TaskRepository,
    private activity: ActivityLogger,
    private tx: TransactionRunner,
  ) {}

  async execute(ctx: RequestContext, input: ChangeTaskStatusInput) {
    const data = changeTaskStatusSchema.parse(input);
    ctx.require("task.update");

    return this.tx.run(async () => {
      const task = await this.tasks.findById(ctx.workspaceId, data.taskId);
      const before = task.status;
      task.changeStatus(data.status); // aturan transisi di domain
      await this.tasks.save(task);
      await this.activity.log(ctx, {
        entityType: "task",
        entityId: task.id,
        action: "status_changed",
        entityLabel: task.title,
        changes: { status: { before, after: task.status } },
      });
      return toTaskDto(task);
    });
  }
}
```

`TransactionRunner` diimplementasikan oleh `DrizzleTransactionRunner` (`infrastructure/db/drizzle-transaction-runner.ts`). Transaksi aktif disimpan di `AsyncLocalStorage`, jadi repository tidak menerima `tx` sebagai argumen: cukup pakai `executor(db)` yang mengembalikan transaksi aktif atau koneksi biasa. Panggilan `run` bersarang ikut transaksi luar.

```ts
// src/infrastructure/repositories/drizzle-task-repository.ts (gambaran)
async findById(workspaceId: string, id: string) {
  const [row] = await executor(this.db).select().from(task).where(/* ... */);
  // ...
}
```

Server action di `presentation/actions` hanya: ambil sesi → bangun `ctx` → panggil use case → `revalidatePath` → kembalikan hasil atau pesan error ramah.

## Autentikasi

Better Auth (email + kata sandi) hanya dipakai di infrastructure; lapisan lain memakai port `AuthService`.

- `src/proxy.ts` (Next.js 16, pengganti middleware) hanya mengecek **ada/tidaknya cookie sesi** untuk semua path kecuali yang publik (`/`, `/login`, `/register`, `/invite/*`, `/api/*`, file statis), lalu mengarahkan ke `/login?next=<path>`. Tidak ada query database di proxy. `proxy.ts` berada di luar elemen boundaries sehingga boleh import `infrastructure/auth/session-cookie`.
- Validasi sesi sebenarnya: `getUserContext()` / `getRequestContext()` di `lib/request-context.ts` (di-`cache` per request). Layout `(app)` memanggilnya di dalam `<Suspense>` dan **setiap server action wajib memanggilnya sendiri**; tanpa sesi valid → redirect `/login`.
- Karena `cacheComponents` aktif, komponen yang membaca sesi harus berada di dalam `<Suspense>` miliknya sendiri di halaman (layout `(app)` tidak ikut dirender ulang saat navigasi antar-halaman di dalamnya).
- Daftar/masuk/keluar lewat server action (`presentation/actions/auth.ts`) yang memanggil `AuthService`; cookie sesi ditulis plugin `nextCookies`. Error Better Auth dipetakan ke `AuthenticationError(reason)` di infrastructure, lalu ke pesan ramah di `presentation/errors/auth-message.ts`.
- Parameter `next` setelah login hanya menerima path internal (`safeRedirectPath`) agar tidak bisa dipakai untuk open redirect. Halaman publik ditolak sebagai tujuan, kecuali `/invite/<token>` (`isInvitePath`). Halaman Daftar juga membawa `next`, tetapi hanya path undangan; selain itu user baru selalu ke onboarding.
- Instance Better Auth di-cache per modul (`getAuth()`), bukan di `globalThis`, agar perubahan konfigurasi seperti hook langsung berlaku setelah hot reload; koneksi database tetap dipakai bersama lewat `getDb()`.
- Form yang menunggu data request (misal `?next=` di halaman Masuk) tidak dipakai sebagai fallback `<Suspense>`: fallback diganti elemen baru saat data siap sehingga isian pengguna hilang. Tunda bagian kecilnya saja (input tersembunyi) atau pakai spinner sebagai fallback.

## Workspace & onboarding

- Konteks dua tingkat di `application/context/request-context.ts`:
  - `UserContext`: `user` + `session`. Dipakai use case yang berjalan sebelum ada workspace (`CreateWorkspace`) dan What's New.
  - `RequestContext`: `UserContext` + `workspaceId`, `workspaceName`, `memberId`, `roleId`, `permissions`, `can()`, `require()`. Dibuat `createRequestContext()` dari keanggotaan aktif.
- `ResolveRequestContext` memilih workspace: `user_preference.default_workspace_id` bila user anggota aktif di sana, selain itu workspace yang paling awal ia ikuti. Null → belum onboarding.
- `getRequestContext()` (lib) mengarahkan user tanpa workspace ke `/onboarding`; `getUserContext()` hanya butuh sesi (dipakai layout dan langkah 1 onboarding).
- **Semua query data workspace memakai `ctx.workspaceId`**, bukan nilai dari input; repository menerima `workspaceId` sebagai argumen pertama dan data milik workspace lain diperlakukan sebagai tidak ada (`NotFoundError`). Skema Zod tidak punya field `workspaceId`, jadi nilai dari form ikut terbuang.
- Onboarding (route group `(onboarding)`, di luar `AppShell`): 1) nama workspace → `CreateWorkspace` membuat workspace, role bawaan Owner/Admin/Member, member Owner, dan `default_workspace_id` dalam satu transaksi; 2) client pertama → `CreateClient`; 3) project + tugas pertama → `SetUpFirstProject` (memanggil `CreateProject` dan `CreateTask` dalam satu transaksi). Langkah 2 dan 3 bisa dilewati; semuanya berakhir di Hari Ini. Client dari langkah 2 dibawa lewat `?client=` dan divalidasi ulang oleh use case.
- Daftar akun mengarah langsung ke `/onboarding`; satu user hanya membuat satu workspace (MVP), workspace kedua ditolak `ConflictError`.
- Slug workspace unik global: dicek lebih dulu, lalu insert `ON CONFLICT (slug) DO NOTHING`; bila keduluan pendaftar lain, use case mencoba slug berikutnya (`nama-2`, ...). Slug project unik per workspace; kode client kosong dibuat dari nama (`PT Nusantara` → `NUSA`, bentrok → `NUSA2`).
- Pengaturan → Workspace: `RenameWorkspace` (permission `workspace.manage`); slug tidak ikut berubah. Nama workspace tampil di sidebar dan disegarkan dengan `refresh()`.

## Log aktivitas

- Port `ActivityLogger.log(actor, entry)` di `application/ports/activity-logger.ts`; implementasi `DrizzleActivityLogger` menulis lewat `executor(db)` sehingga ikut transaksi `TransactionRunner` yang sedang berjalan: mutasi gagal → log batal, log gagal → mutasi batal (dibuktikan `tests/integration/activity-log.test.ts`).
- Wajib dipanggil di setiap use case yang mengubah data, di dalam `tx.run` yang sama. Review PR/task menolak use case mutasi tanpa log. Saat ini: `CreateWorkspace`, `RenameWorkspace`, `CreateClient`, `CreateProject`, `CreateTask` (`SetUpFirstProject` lewat use case di dalamnya), `CreateRole`, `RenameRole`, `UpdateRolePermissions`, `DeleteRole`, `InviteMember`, `RevokeInvitation`, `AcceptInvitation`, `ChangeMemberRole`, `SetMemberStatus`, `UpdateClient`, `SetClientStatus`, `DeleteClient`, `RestoreClient`, `UpdateProject`, `SetProjectStatus`, `DeleteProject`, `RestoreProject`, `AddProjectMember`, `RemoveProjectMember`, `UpdateTask`, `ChangeTaskStatus`, `UndoTaskStatusChange`, `DeleteTask`, `RestoreTask`, `AddChecklistItem`, `UpdateChecklistItem`, `MoveChecklistItem`, `DeleteChecklistItem`, `CreateLabel`, `UpdateLabel`, `DeleteLabel` (`QuickAddTask` lewat `CreateLabel` dan `CreateTask` di dalamnya).
- `created_at` diisi `clock_timestamp()` oleh `DrizzleActivityLogger` (bukan bawaan `now()` yang sama untuk satu transaksi), jadi beberapa log dalam satu transaksi tetap berurutan. `UndoTaskStatusChange` bergantung pada urutan ini.
- `actor` = `{ workspaceId, user }`; `RequestContext` memenuhinya. Use case sebelum ada workspace (`CreateWorkspace`) memakai workspace yang baru dibuat.
- `entry` = `entityType`, `entityId`, `action`, `entityLabel` (nama yang mudah dikenali untuk kalimat), `changes`. Nilai `entityType`/`action` yang sah ada di `domain/entities/activity.ts` (`ACTIVITY_ENTITY_TYPES`, `ACTIVITY_ACTIONS`); task baru menambah nilai dan template di sana.
- `changes` dibuat dengan `diffChanges(before, after)`: hanya field yang berubah (data baru: `before = {}`), Date jadi ISO string. Field sensitif (`password`, `token`, `token_hash`, `accessToken`, `secret`, ...) selalu dibuang, juga oleh `createActivityLog` bila terlanjur dikirim.
- `summary` dibuat `activitySummary()` dari template per aksi (misal `Sari mengubah nama workspace dari "A" menjadi "B"`, `Cahyo memindahkan "Fix PDF" dari Dikerjakan ke Selesai`) dan disimpan, jadi halaman Aktivitas tidak merakit kalimat. Pelaku null ditulis "Sistem".
- `metadata` berisi IP (`x-forwarded-for`) dan user agent request, diisi container lewat `headers()`.
- Masuk/keluar dicatat hook Better Auth `databaseHooks.session.create.after` / `delete.after` (`infrastructure/activity/session-activity.ts`) di workspace aktif user (`entityType = user`, aksi `logged_in`/`logged_out`). User tanpa workspace (tepat setelah daftar) tidak dicatat; gagal mencatat hanya ditulis ke log server dan tidak menggagalkan masuk/keluar.
- Baca: `ListActivity` (halaman `/activity`: filter anggota, jenis data, aksi, rentang tanggal WIB inklusif; 30 per halaman, Sebelumnya/Berikutnya) dan `GetEntityHistory` (tab Riwayat, 50 terbaru satu data). Tanpa `activity.view_all` keduanya hanya mengembalikan aksi user sendiri dan filter anggota disembunyikan. Filter dari URL yang rusak diabaikan, bukan error.
- UI: molecules `ActivityList` (dikelompokkan per hari WIB), `ActivityFilters` (form GET `next/form`), `PaginationLinks`; organism `HistoryTab` (data lewat props) dipakai di Pengaturan → Riwayat workspace, tab Riwayat detail client, project, dan panel detail tugas.
- Pengecualian: penanda pribadi milik user sendiri yang bukan data kerja, yaitu status baca What's New (`user_preference.last_seen_version`), tidak dicatat dan tidak butuh permission. Use case-nya tetap lewat `TransactionRunner`.

## Permission

- Kode permission didefinisikan di `domain/value-objects/permission.ts`: `workspace.manage`, `member.manage`, `client.manage`, `project.manage`, `project.view_all`, `task.create`, `task.update`, `task.delete_any`, `report.view_all`, `data.transfer`, `activity.view_all`. Label dan penjelasan bahasa awam untuk UI ada di `presentation/components/molecules/permission-labels.ts`.
- Role bawaan (`SYSTEM_ROLES` di `domain/entities/role.ts`) dibuat untuk setiap workspace baru: Owner dan Admin semua permission, Member `project.view_all`, `task.create`, `task.update`. `effectivePermissions()` membuat Owner bawaan selalu punya semua permission dan membuang kode yang tidak dikenal.
- `RequestContext.require(code)` dipakai di use case (melempar `ForbiddenError`); UI memakai `ctx.can(code)` hanya untuk menyembunyikan/mengunci kontrol sebagai kenyamanan. Permission dibaca ulang dari role di setiap request, jadi perubahan role langsung berlaku tanpa keluar-masuk.
- Aturan role di domain (`role.ts`): permission Owner tidak bisa diubah (`assertPermissionsEditable`), nama role bawaan tetap (`assertRenamable`), role bawaan dan role yang masih dipakai anggota atau undangan tertunda tidak bisa dihapus (`assertDeletable`). Pelanggaran melempar `ProtectedRoleError` / `RoleInUseError`, dipetakan ke pesan ramah di `domain-message.ts`. Nama role unik per workspace tanpa beda huruf besar/kecil (`sameRoleName`).
- Use case role (`application/use-cases/role/`) butuh `member.manage`: `CreateRole` (mulai tanpa permission), `RenameRole`, `UpdateRolePermissions` (beberapa role sekaligus dalam satu transaksi; role yang isinya sama tidak ditulis/dicatat), `DeleteRole` (undangan lama non-tertunda yang menunjuk role ikut dihapus karena FK). `ListRoles` boleh dibaca semua anggota.
- Pengaturan → Role (`/settings/roles`): organism `RolePermissionTable` (centang dikumpulkan lalu disimpan sekali lewat `saveRolePermissionsAction`; kolom Owner tercentang dan terkunci), `CreateRoleForm`, `CustomRoleItem` (ganti nama + hapus dengan `ConfirmDialog`). Tanpa `member.manage` tabel hanya ditampilkan.
- Visibilitas project: `projectVisibility(ctx)` (`application/context/request-context.ts`) menghasilkan `ProjectVisibility` (`{ scope: "all" }` atau `{ scope: "member", userId }`). `ProjectRepository.findById`, `findBySlug`, `findDeletedById`, dan `list` wajib menerimanya; implementasi Drizzle menambah `EXISTS (project_member ...)` bila scope `member`. Project yang tidak terlihat diperlakukan sebagai tidak ada (`NotFoundError`), misal di `CreateTask`. Syarat SQL-nya ada di `infrastructure/repositories/visible-project.ts` dan dipakai juga query tugas (join ke `project`), jadi tugas di project yang tidak terlihat juga dianggap tidak ada.

## Anggota & undangan

- Undang (`InviteMember`, permission `member.manage`): email dinormalisasi huruf kecil, port `InvitationTokens` membuat token acak (`CryptoInvitationTokens`: 32 byte base64url) dan hanya SHA-256-nya yang disimpan di `invitation.token_hash`. Token asli dikembalikan sekali ke server action, yang mengirim path `/invite/<token>` ke browser; organism `InviteMemberForm` menambahkan alamat situs dan menampilkannya di `CopyLinkField`. Belum ada pengiriman email. Undangan tertunda lain untuk email yang sama dibatalkan dulu (dicatat), jadi satu email satu link berlaku. Email anggota aktif ditolak `ConflictError`.
- Masa berlaku 7 hari (`invitationExpiresAt`). Status `pending` yang lewat waktunya dihitung sebagai `expired` oleh `invitationState()` saat dibaca; kolom status tidak diubah. Waktu sekarang lewat port `Clock` (`systemClock`, `FakeClock` di test).
- Terima (`/invite/[token]`, publik): `GetInvitation` mencari lewat hash token dan menampilkan workspace, role, dan pengundang tanpa login. Tanpa sesi: tombol Daftar/Masuk dengan `?next=/invite/<token>`. Email akun berbeda: pesan + tombol keluar (`signOutToInviteAction`, kembali ke undangan). `AcceptInvitation` (konteks `UserContext`, belum ada permission) mengecek token, masa berlaku, dan email (`assertAcceptable`), menolak user yang sudah aktif di workspace itu atau di workspace lain (MVP satu akun satu workspace), menutup undangan dengan update bersyarat `status = 'pending'` (sekali pakai), membuat member atau mengaktifkan lagi member lama dengan role undangan, mengisi `default_workspace_id`, lalu mencatat `member joined` atas nama user itu.
- Aturan anggota di domain (`memberChangeBlocker` / `assertMemberChange` di `member.ts`, error `MemberRuleError`): hanya Owner (`RequestContext.isOwner`) yang boleh menjadikan, mengubah, atau menonaktifkan Owner; Owner aktif terakhir tidak bisa diturunkan atau dinonaktifkan; anggota tidak bisa menonaktifkan dirinya sendiri. `ListMembers` memakai fungsi yang sama untuk mengunci tombol (`roleChangeBlocker`, `statusChangeBlocker`), dan use case mengecek ulang dengan `countActiveOwners`.
- Nonaktif (`SetMemberStatus`): `findActiveMembership` hanya membaca anggota aktif, jadi anggota nonaktif langsung kehilangan akses (diarahkan ke onboarding) tanpa data dihapus.
- Pengaturan → Anggota (`/settings/members`): semua anggota melihat daftar anggota; undangan tertunda, form undang, dan kontrol ubah hanya untuk `member.manage`. Pilihan role Owner hanya muncul untuk Owner.
- `ListMembers` sengaja menjalankan query berurutan: query paralel (`Promise.all`) di luar transaksi lewat transaction pooler Supabase pernah membuat koneksi macet di status `ClientRead` sampai pool habis dan semua halaman menggantung.

## Client

- Halaman `/clients` (semua anggota boleh melihat): `ListClients` menerima `search` (kode, nama, nama PIC; `ILIKE` dengan `%`/`_` di-escape) dan `status` (`active`/`inactive`) dari URL; nilai rusak diabaikan. Tabel (`ClientTable`) menampilkan jumlah project aktif per client lewat subquery `GROUP BY`. Filter memakai `ClientFilters` (form GET `next/form`).
- Tambah/ubah di panel samping `ClientFormSheet` (`Sheet` + `useActionState`): satu server action `saveClientAction(clientId | null)`; panel ditutup dan toast tampil setelah tersimpan. Teks pilihan kosong disimpan sebagai `null`; email, telepon, dan warna (`#rrggbb`, pilihan `CLIENT_COLORS`) divalidasi di `dto/client.ts`. Kode wajib saat mengubah dan harus unik (`ConflictError` → pesan per field).
- Detail `/clients/[id]`: `GetClient` mengembalikan client + project-nya dengan `projectVisibility(ctx)` yang sama seperti halaman Project (`ProjectRepository.list(..., { clientId })`); id rusak atau client terhapus → `NotFoundError` → `notFound()`. Tab Project dan Riwayat memakai atom `Tabs`.
- Mutasi (permission `client.manage`): `UpdateClient` (hanya field yang berubah dicatat; tanpa perubahan tidak ditulis), `SetClientStatus` (`deactivated`/`activated`), `DeleteClient` (soft delete; `assertClientDeletable` menolak bila masih ada project aktif, project arsip tidak menghalangi → `ClientInUseError`), `RestoreClient` (tombol Urungkan di toast). Hapus tidak memakai dialog konfirmasi karena bisa diurungkan.
- Client nonaktif tetap bisa dibuka dan project-nya tetap ada, tetapi tidak muncul di pilihan client saat membuat project (tombol Tambah project di detail client juga disembunyikan). Project lama yang client-nya nonaktif tetap bisa diubah tanpa mengganti client.

## Project

- Halaman `/projects` (semua anggota, mengikuti `projectVisibility`): `ListProjects` menerima `search` (nama, slug, atau alias; `ILIKE` + `EXISTS project_alias`) dan `status` (`active` bawaan, `archived`, `all`) dari URL; nilai rusak diabaikan. Tabel `ProjectTable` (nama + warna, kode client, status), filter `ProjectFilters` (form GET). Pilihan client untuk form hanya client aktif dan hanya dikirim bila user punya `project.manage`.
- Tambah/ubah di panel samping `ProjectFormSheet` (`saveProjectAction(projectId | null)`), dibuka dari halaman Project atau detail client (client sudah terpilih). Isian: client, nama, alias ("Nama lain", dipisah koma), slug ("Alamat halaman"; kosong saat tambah = dari nama, bentrok → `nama-2`; yang diketik dan bentrok → `ConflictError` per field), deskripsi, warna (molecule `ColorPicker`, dipakai juga form client), link repo/stage/production (tanpa `https://` otomatis ditambahkan; hanya http/https). Bila slug berubah, halaman pindah ke alamat baru (`router.replace`).
- Alias (`domain/value-objects/project-alias.ts`): `normalizeProjectAlias` (huruf kecil, spasi dirapikan), `parseProjectAliases` (pisah koma/baris baru, buang kosong dan dobel); maksimal 20 alias, 50 huruf. Disimpan urut abjad lewat `replaceAliases`. Unik per workspace (index `project_alias_workspace_alias_idx`): use case mengecek `findTakenAliases` lebih dulu dan melempar `ProjectAliasTakenError(alias)` (turunan `ConflictError`), dipetakan action ke pesan di field Nama lain. Alias project yang dihapus tetap miliknya agar bisa dipulihkan. Perubahan alias dicatat di log sebagai field `aliases` (tanpa alias = null).
- Detail `/projects/[slug]`: `GetProject` (lewat `findBySlug` + client, alias, anggota; pilihan anggota/client hanya untuk `project.manage`); slug rusak atau project tidak terlihat → `notFound()`. Header: warna, nama, status, client, deskripsi, alias, link. Tab Daftar tugas (lihat bagian Tugas), Board (masih kosong, isi di T-16), Anggota (`ProjectMembers`), dan Riwayat (`HistoryTab`).
- Mutasi (permission `project.manage`, project harus terlihat oleh user): `CreateProject`, `UpdateProject` (hanya field yang berubah dicatat; tanpa perubahan tidak ditulis), `SetProjectStatus` (`archived` / `activated`), `DeleteProject` (soft delete) + `RestoreProject` (tombol Urungkan, tanpa dialog konfirmasi), `AddProjectMember` (anggota workspace aktif, lewat `memberId`; sudah ada → tidak dicatat ulang) dan `RemoveProjectMember` (aksi log `member_added` / `member_removed` dengan nama anggota di `changes.member`).
- Project arsip tetap bisa dibuka dan tidak menghalangi client dihapus; project yang dihapus juga tidak dihitung sebagai project aktif client.

## Tugas

- Aturan di `domain/entities/task.ts`:
  - `changeTaskStatus(state, to, now)`: tugas berjalan (Belum mulai, Dikerjakan, Tertahan) boleh pindah ke status mana pun; tugas yang ditutup (Selesai, Dibatalkan) hanya bisa dibuka lagi ke Belum mulai/Dikerjakan (`allowedNextStatuses`, pelanggaran → `TaskStatusTransitionError`). `startedAt` diisi sekali saat pertama Dikerjakan/Selesai dan tidak dikosongkan lagi; `completedAt` diisi saat Selesai dan dikosongkan saat keluar dari Selesai.
  - `taskIndicators(task, today)`: "terlambat" = belum ditutup dan `dueDate` sebelum hari ini; "tertunda" = Tertahan, atau Belum mulai yang punya `startedAt`, dihitung sejak `startedAt` (atau `createdAt` bila belum pernah dimulai). Hari dihitung di kalender Jakarta (`value-objects/calendar-date.ts`); 0 hari tidak ditampilkan. `today` dari port `Clock`.
- Use case (`application/use-cases/task/`): `CreateTask` (`task.create`; judul + prioritas/tenggat/deskripsi opsional, penanggung jawab = pembuat), `GetTask` (panel detail + pilihan label/penanggung jawab + `canUpdate`/`canDelete`), `ListProjectTasks` (tugas berjalan urut posisi, lalu yang ditutup), `UpdateTask` (`task.update`; isian + label, hanya field yang berubah dicatat; label dicatat sebagai daftar nama; penanggung jawab harus anggota aktif), `ChangeTaskStatus` (`task.update`; status sama tidak dicatat; log `status_changed` memuat `status`, `startedAt`, `completedAt` sebelum/sesudah), `UndoTaskStatusChange` (tombol Urungkan: baca log `status_changed` terakhir user untuk tugas itu dan kembalikan status + waktu persis seperti sebelumnya; ditolak `UndoUnavailableError` bila status sudah berubah lagi; bukan transisi biasa sehingga Selesai → Tertahan boleh), `DeleteTask`/`RestoreTask` (soft delete; tugas buatan sendiri cukup `task.update`, buatan orang lain butuh `task.delete_any`).
- Checklist (`task.update`): `AddChecklistItem` (maks. 100 poin, `ChecklistFullError`), `UpdateChecklistItem` (centang/ganti teks), `MoveChecklistItem` (tukar posisi dengan poin di atas/bawahnya), `DeleteChecklistItem`. Semua dicatat sebagai `task updated` dengan `changes.checklistItem` (`{ title, done }` sebelum/sesudah, null = belum ada/dihapus) atau `changes.checklistOrder` (daftar judul), dan `activitySummary` membuat kalimatnya.
- Label (`application/use-cases/label/`): semua anggota bisa melihat dan memasang label di tugas; tambah/ubah/hapus label di Pengaturan → Label butuh `workspace.manage`. Nama unik per workspace tanpa beda huruf besar/kecil (`ConflictError`). Hapus label permanen (dengan `ConfirmDialog`), `task_label` ikut terhapus lewat FK cascade.
- UI: tab Daftar tugas di halaman project (`TaskList` + `TaskFormSheet`). Panel detail `TaskDetailSheet` terbuka selama alamat berisi `?task=<id>` (dibaca halaman di dalam `<Suspense>` sendiri, tugas yang tidak ada → panel tidak dibuka) dan ditutup dengan `router.replace` ke alamat tanpa parameter. Panel **tidak modal** (`modal={false}`, klik di luar tidak menutup): panel modal mengunci pointer, fokus, dan pembaca layar di luar panel sehingga tombol Urungkan di toast tidak bisa ditekan. Pindah status lewat `TaskStatusControl` (status yang tidak boleh dinonaktifkan) dengan toast Urungkan; centang checklist memakai `useOptimistic`.
- Quick add (T-13):
  - Parser di `domain/value-objects/quick-add.ts`, dipakai sama persis oleh pratinjau di browser dan use case di server. `parseQuickAdd(text, { today, projects })` memisahkan token `!p0`–`!p4` (prioritas), `#label` (diawali huruf, maks. 30 huruf), `@dd-mm` / `@dd-mm-yyyy` / `@hariini` / `@besok` / `@lusa` (tenggat; `@dd-mm` = tanggal itu yang terdekat mulai hari ini, jadi yang sudah lewat tahun ini jatuh ke tahun depan). Token tidak sah tetap menjadi judul; prioritas/tenggat ganda memakai yang terakhir. Kata di depan dicocokkan ke alias, slug, atau nama project (dicoba dari 4 kata sampai 1, minimal satu kata tersisa untuk judul), lalu ke kode client; kode client dengan beberapa project menghasilkan beberapa kandidat. `quickAddTitle` mengembalikan kata di depan ke judul bila pengguna memilih project di luar kandidat.
  - `GetQuickAddOptions`: project aktif yang terlihat (`projectVisibility`) + alias (`ProjectRepository.listWorkspaceAliases`, satu query) + kode client, label, dan `canCreateLabels` (`workspace.manage`); tanpa `task.create` semuanya kosong dan kolom tidak ditampilkan. Dibaca di layout `(app)` bersama data header.
  - `QuickAddTask` (`task.create`): parse ulang teks dengan `Clock`, project = `projectId` pilihan pengguna atau satu-satunya kandidat, selain itu `QuickAddProjectRequiredError` (action mengembalikan `needsProject`). Project arsip/tidak terlihat → `NotFoundError`. Label yang belum ada dibuat lewat `CreateLabel` bila user punya `workspace.manage`, selain itu dilewati dan dilaporkan di toast. Tugas dibuat lewat `CreateTask` (kini menerima `labelIds`), semuanya dalam satu transaksi.
  - UI: organism `QuickAddBar` di tengah bar atas (`Header`), molecule `QuickAddPreview`. Project bawaan = project halaman yang sedang dibuka (`projectSlugOf(usePathname())`, dibungkus `<Suspense>` sendiri seperti `Sidebar`). Shortcut `N` memfokuskan kolom kecuali saat mengetik di input/textarea/select atau ada dialog modal. Enter menyimpan, Esc mengosongkan; setelah tersimpan kolom dikosongkan dan tetap fokus untuk tugas berikutnya, toast punya tombol Buka ke `taskPath(slug, id)`.
- Deskripsi disimpan sebagai markdown dan dirender molecule `MarkdownText` (react-markdown + remark-gfm; HTML mentah tidak dirender, link dibuka di tab baru).

## Export & import

- Format file: `{ meta: { format_version, app_version, exported_at, workspace }, data: { clients: [], projects: [], ... } }`.
- Export memakai Route Handler dengan `ReadableStream` agar tidak terkena batas body Vercel (sekitar 4,5 MB).
- Import: file dibaca di browser, divalidasi dengan skema Zod yang sama, lalu dikirim bertahap per jenis data dan per batch (misal 500 baris) ke server action. Urutan: role → member → client → project → label → task → checklist → task_label → activity_log.
- `format_version` dinaikkan bila struktur file berubah; importer wajib bisa membaca versi sebelumnya.

## UI: Atomic Design & app shell

| Tingkat | Isi saat ini | Aturan |
| --- | --- | --- |
| Atoms | shadcn/ui (`Button`, `Input`, `Textarea`, `Checkbox`, `Badge`, `Avatar`, `Kbd`, `Spinner`, `DropdownMenu`, `AlertDialog`, `Sheet`, `Tabs`, `Toaster`, ...) + `Icon`, `NativeSelect` | Tanpa logika bisnis |
| Molecules | `FormField`, `FormAlert`, `StatusPill`, `PriorityBadge`, `SearchBox`, `EmptyState`, `ConfirmDialog`, `WhatsNewEntryCard`, `OnboardingSteps`, `ActivityList`, `ActivityFilters`, `PaginationLinks`, `CopyLinkField`, `DateText`, `ClientCodeBadge`/`ClientColorDot`, `ClientFilters`, `ColorPicker`, `ProjectStatusBadge`, `ProjectFilters`, `TaskIndicators`, `LabelBadge`, `DueDateText`, `MarkdownText`, `QuickAddPreview` (+ label `PERMISSION_LABELS`, `CLIENT_COLOR_LABELS`, `PROJECT_STATUS_LABELS`) | Data lewat props, tidak memanggil server action |
| Organisms | `Sidebar`, `Header`, `UserMenu`, `MarkWhatsNewSeen`, form auth, form onboarding, `WorkspaceNameForm`, `HistoryTab`, `RolePermissionTable`, `CreateRoleForm`, `CustomRoleItem`, `InviteMemberForm`, `PendingInvitationItem`, `MemberItem`, `AcceptInvitationButton`, `ClientFormSheet`, `ClientTable`, `ClientActions`, `ProjectFormSheet`, `ProjectTable`, `ProjectActions`, `ProjectMembers`, `TaskList`, `TaskFormSheet`, `TaskDetailSheet`, `TaskStatusControl`, `TaskEditForm`, `TaskChecklist`, `LabelItem`, `CreateLabelForm`, `QuickAddBar` | Boleh memanggil server action |
| Templates | `AppShell`, `PageLayout`, `ComingSoonPage`, `OnboardingLayout`, `AuthCardLayout` | Kerangka tanpa data; isi lewat props/slot |

- Layout `(app)` membungkus semua halaman dengan `AppShell`: sidebar (desktop) atau laci `Sheet` (HP, < 768 px), bar atas berisi `UserMenu`, dan footer versi dari `package.json`. Data user untuk header diambil di layout dalam `<Suspense>` sendiri.
- `Sidebar` membaca menu aktif dengan `usePathname` di dalam `<Suspense>` (fallback tanpa menu aktif), karena dengan `cacheComponents` hook itu bisa menunda render di route berparameter dinamis.
- Label status dan prioritas untuk UI ada di `STATUS_STYLES` (`status-pill.tsx`) dan `PRIORITY_STYLES` (`priority-badge.tsx`); nilai validnya tetap dari domain.
- Tema: `next-themes` menaruh kelas `dark` di `<html>` (`suppressHydrationWarning` di root layout). Pilihan saat ini disimpan di browser (localStorage); sinkron ke `user_preference.theme` belum dibuat (butuh use case + log aktivitas).
- Warna: token di `src/app/globals.css` (`:root` dan `.dark`), termasuk `success`/`warning`/`danger` untuk status (hijau = selesai, kuning = tertahan, merah = mendesak; selalu disertai teks/ikon). `tests/design/contrast.test.ts` memastikan pasangan teks/latar ≥ 4.5:1 dan cincin fokus ≥ 3:1 di kedua tema; token baru yang dipakai untuk teks wajib ditambahkan ke test itu.

## What's New

- Isi di `src/content/whats-new.ts` (entri terbaru di atas); `latestWhatsNewVersion` = versi entri teratas. Patch tanpa entri tidak memunculkan badge.
- Perbandingan versi di `domain/value-objects/app-version.ts` (`compareVersions`, `hasUnseenVersion`; `last_seen_version` kosong atau rusak dianggap belum membaca).
- Layout `(app)` membaca `GetWhatsNewStatus` di dalam `<Suspense>` sendiri (di-`cache` per request karena sidebar dirender dua kali) lalu mengirim `hasUnseenWhatsNew` ke `Sidebar`, yang menampilkan titik merah di menu What's New.
- Halaman `/whats-new` memasang `MarkWhatsNewSeen` (client) yang memanggil server action `markWhatsNewSeenAction` di `useEffect`, bukan saat render server, agar prefetch tautan tidak ikut menandai. Action memanggil `refresh()` (`next/cache`) bila nilai berubah, karena layout tidak dirender ulang saat navigasi.

## Error & UX

- Error domain dipetakan ke pesan bahasa awam di presentation ("Kamu tidak punya akses untuk menghapus task ini"): `presentation/errors/domain-message.ts` untuk `ForbiddenError`/`NotFoundError`; error khusus form (misal `ConflictError` kode client) ditangani action sebagai pesan per field.
- Helper form server action (`FormState`, `fieldErrorsOf`, `formText`) ada di `presentation/actions/form-state.ts` (bukan file `"use server"`).
- Mutasi di client memakai optimistic update + toast dengan tombol **Urungkan** (memanggil use case kebalikan, mis. restore). Pakai `useUndoToast()` dari `presentation/hooks` (durasi 5 detik).
- Dialog konfirmasi (`ConfirmDialog`) hanya untuk aksi yang tidak bisa diurungkan, misal hapus permanen.
- Next.js 16 menyimpan halaman yang baru ditinggalkan secara tersembunyi di DOM, jadi id elemen bisa bentrok antar-halaman (misal `field-name` dari form Daftar). Form baru memberi `FormField` id berawalan modul (`client-name`), dan e2e memakai teks persis (`exact: true`) bila teks yang sama mungkin ada di halaman tersembunyi.

## Testing

| Jenis | Alat | Cakupan wajib |
| --- | --- | --- |
| Unit | Vitest | Domain (transisi status, permission, parser quick add, parser list.txt) dan use case dengan repository palsu |
| Integrasi | Vitest + database dev/lokal | Repository Drizzle, exporter/importer bolak-balik (export → import → data sama) |
| E2E | Playwright | Alur utama per fitur: login, buat task, pindah status, laporan, export/import |

Lokasi file test:

- Unit test ditaruh di samping file yang diuji: `task.ts` → `task.test.ts` (`.test.tsx` untuk komponen, memakai Testing Library + jsdom).
- Test lintas lapisan di `tests/` (misal `tests/architecture`); E2E di `tests/e2e/*.spec.ts`.
- E2E yang butuh keadaan awal panjang bila dibuat lewat UI (anggota kedua dengan project, `seedMemberWithProjects`) atau waktu yang berlalu (undangan kedaluwarsa, `expireInvitation`) mengubahnya langsung di database dev lewat `tests/e2e/db.ts`; datanya harus berada di workspace milik user e2e agar ikut terhapus di `global-teardown.ts`.
- E2E memakai dev server (`npm run dev`) dan database dev remote; alur panjang (dua akun, misal `members.spec.ts`) memakai `test.slow()`.
- Test integrasi di `tests/integration` memakai `DATABASE_URL` dari `.env.local` dan berjalan di dalam transaksi yang selalu dibatalkan, sehingga tidak meninggalkan data. Tanpa `DATABASE_URL` test ini dilewati.
- Komponen shadcn/ui dipasang dengan `npx shadcn add <nama>` dan masuk ke `presentation/components/atoms` (alias di `components.json`).
