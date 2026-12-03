# Changelog

Semua perubahan penting dicatat di file ini. Format mengikuti [Keep a Changelog](https://keepachangelog.com/id-ID/1.1.0/) dan versi mengikuti [Semantic Versioning](https://semver.org/lang/id/). Aturan pengisian: [docs/03-guides/conventions.md](docs/03-guides/conventions.md#changelogmd-untuk-developer).

## [Belum dirilis]

## [0.13.0] - 2026-12-03

### Ditambahkan

- Parser quick add di domain (`domain/value-objects/quick-add.ts`): `parseQuickAdd` membaca `<kode client/alias project> <judul> !p0-4 #label @dd-mm`, juga `@dd-mm-yyyy`, `@hariini`, `@besok`, `@lusa`; `@dd-mm` = tanggal terdekat mulai hari ini. Kata di depan dicocokkan ke alias, slug, atau nama project (sampai 4 kata, terpanjang dulu), lalu kode client. Token yang tidak sah (`!p9`, `@rizaldi`, `#12`, `@31-02`) tetap menjadi judul. `quickAddTitle` mengembalikan kata di depan ke judul bila pengguna memilih project lain (T-13).
- Use case `QuickAddTask` (parse ulang di server, pilih project dari teks/pilihan pengguna, buat label yang belum ada bila punya `workspace.manage` atau lewati, lalu `CreateTask`, semua dalam satu transaksi) dan `GetQuickAddOptions` (project aktif yang terlihat + alias + kode client, label, izin membuat label); error `QuickAddProjectRequiredError` (T-13).
- Kolom quick add di bar atas (`QuickAddBar`) dengan pratinjau `QuickAddPreview` (judul, project, prioritas, label, tenggat), pilihan project bila tidak dikenali (dipersempit ke project client bila kode client punya beberapa project), project halaman yang sedang dibuka sebagai bawaan, shortcut `N`, Enter simpan, Esc batal; toast dengan tombol Buka (T-13).
- `ProjectRepository.listWorkspaceAliases`, helper `taskPath` dan `projectSlugOf` di `lib/routes.ts` (T-13).
- Test unit parser (20 contoh + tanggal), use case quick add, test integrasi quick add dengan database, dan e2e tambah tugas lewat quick add dalam 2 interaksi (T-13).

### Diubah

- `CreateTask` menerima `labelIds` (label ikut dicatat di log `created`) dan butuh `LabelRepository` (T-13).
- `Header` menampilkan quick add di tengah bar atas; tulisan TaskFlow di desktop disembunyikan (`md:hidden`) agar tidak memakan tempat (T-13).

## [0.12.0] - 2026-12-01

### Ditambahkan

- Entity `Task` lengkap (deskripsi markdown, prioritas P0–P4, tenggat, penanggung jawab, `startedAt`/`completedAt`) dengan aturan pindah status `changeTaskStatus`: tugas berjalan boleh pindah ke status mana pun, tugas Selesai/Dibatalkan harus dibuka lagi (Belum mulai/Dikerjakan) dulu; `startedAt` diisi sekali saat Dikerjakan/Selesai, `completedAt` saat Selesai dan dikosongkan saat dibuka lagi (T-12).
- Penanda `taskIndicators`: "Terlambat X hari" (tenggat lewat, belum ditutup) dan "Tertunda X hari" (Tertahan, atau Belum mulai padahal pernah dikerjakan), dihitung per hari kalender Jakarta lewat `domain/value-objects/calendar-date.ts` (T-12).
- Use case `GetTask`, `ListProjectTasks`, `UpdateTask` (isian + label), `ChangeTaskStatus`, `UndoTaskStatusChange` (mengembalikan status dan waktu dari log `status_changed` terakhir user), `DeleteTask`/`RestoreTask` (soft delete; tugas orang lain butuh `task.delete_any`), `AddChecklistItem`, `UpdateChecklistItem`, `MoveChecklistItem`, `DeleteChecklistItem` (T-12).
- Label workspace: entity `Label`, `LabelRepository` + `DrizzleLabelRepository`, use case `ListLabels`, `CreateLabel`, `UpdateLabel`, `DeleteLabel` (permission `workspace.manage`, nama unik tanpa beda huruf besar/kecil), halaman Pengaturan → Label (`/settings/labels`) (T-12).
- Halaman project: tab Daftar tugas (`TaskList`, tombol Tambah tugas `TaskFormSheet`) dan panel detail tugas `TaskDetailSheet` lewat `?task=<id>` berisi status (dengan toast Urungkan), isian, label, checklist, Riwayat, dan Hapus dengan toast Urungkan (T-12).
- Log aktivitas: jenis data `label`, kalimat untuk ubah judul, label, dan checklist tugas (tambah, centang, ubah, hapus, urutan) (T-12).
- Molecules `TaskIndicators`, `LabelBadge`, `DueDateText`, `MarkdownText` (react-markdown + remark-gfm, tanpa HTML mentah); organisms `TaskList`, `TaskFormSheet`, `TaskDetailSheet`, `TaskStatusControl`, `TaskEditForm`, `TaskChecklist`, `LabelItem`, `CreateLabelForm` (T-12).
- Test unit transisi status dan penanda, use case tugas/label (termasuk `task.delete_any`), test integrasi `DrizzleTaskRepository`/`DrizzleLabelRepository`, dan e2e buat tugas → ubah status → urungkan → selesai → hapus → urungkan (T-12).

### Diubah

- `CreateTask` menerima deskripsi, prioritas, dan tenggat; `TaskRepository` diperluas (detail, daftar per project, ubah, soft delete, label, checklist) (T-12).
- Syarat project terlihat dipindah ke `infrastructure/repositories/visible-project.ts` dan dipakai bersama query project dan tugas (T-12).
- `DrizzleActivityLogger` mengisi `created_at` dengan `clock_timestamp()` sehingga beberapa log dalam satu transaksi tetap berurutan (sebelumnya sama persis karena `now()`) (T-12).

## [0.11.0] - 2026-12-01

### Ditambahkan

- Halaman Project (`/projects`): tabel nama, client, dan status; cari nama/alamat/alias dan filter Aktif/Diarsipkan/Semua lewat URL (bawaan: aktif); tambah project di panel samping `ProjectFormSheet` (T-11).
- Halaman project `/projects/[slug]`: header (warna, status, client, deskripsi, alias, link repo/stage/production), tab Daftar tugas dan Board (isi menyusul di T-15/T-16), tab Anggota, dan tab Riwayat; tombol Ubah, Arsipkan/Aktifkan lagi, dan Hapus dengan toast Urungkan (T-11).
- Alias project: `normalizeProjectAlias`/`parseProjectAliases`, unik per workspace tanpa beda huruf besar/kecil, `ProjectAliasTakenError`; alias project yang dihapus tetap miliknya (T-11).
- Anggota project: `AddProjectMember`/`RemoveProjectMember` (permission `project.manage`), dipakai role tanpa `project.view_all` (T-11).
- Use case `UpdateProject`, `SetProjectStatus`, `DeleteProject` (soft delete), `RestoreProject`, `GetProject`; aksi log baru `archived`, `member_added`, `member_removed` beserta kalimatnya (T-11).
- Tombol Tambah project di detail client (client sudah terpilih), dan nama project di sana menjadi tautan ke halaman project (T-11).
- Molecules `ColorPicker`, `ProjectStatusBadge`, `ProjectFilters`; organisms `ProjectTable`, `ProjectActions`, `ProjectMembers` (T-11).
- Test unit alias dan use case project, test integrasi `DrizzleProjectRepository` (alias unik, cari lewat alias, arsip, hapus/pulihkan, anggota project), dan e2e buat project dari client → ubah alamat → arsipkan serta tambah/keluarkan anggota project (T-11).

### Diubah

- `CreateProject` menerima alamat, deskripsi, warna, link, dan alias; log project baru mencatat semua isian (T-11).
- `ProjectRepository` diperluas (`findBySlug`, `findDeletedById`, `update`, `softDelete`, `restore`, alias, anggota) dan `list` menerima filter `status`/`search`; `ListProjects` kini butuh `ClientRepository` untuk pilihan client (T-11).
- Pilihan client saat membuat project hanya client aktif (T-11).
- Skema `optionalText`/`optionalColor` dipindah ke `application/dto/form-fields.ts`, pola `ILIKE` ke `infrastructure/repositories/like-pattern.ts`, dan pilihan warna form client memakai `ColorPicker` (T-11).
- E2E `roles.spec.ts` membaca tabel "Daftar project"; `seedMemberWithProjects` bisa tanpa project yang ditugaskan dan bisa mematikan "Lihat semua project" untuk Member (T-11).

## [0.10.0] - 2026-12-01

### Ditambahkan

- Halaman Client (`/clients`): tabel dengan kode berwarna, PIC, kontak, jumlah project aktif, dan status; pencarian kode/nama/PIC dan filter aktif/nonaktif lewat URL; tambah dan ubah client di panel samping (`ClientFormSheet`) (T-10).
- Detail client (`/clients/[id]`): info PIC/email/telepon/catatan, tab Project (mengikuti visibilitas project) dan tab Riwayat; tombol Ubah, Nonaktifkan/Aktifkan lagi, dan Hapus dengan toast Urungkan (T-10).
- Use case `UpdateClient`, `SetClientStatus`, `DeleteClient` (soft delete), `RestoreClient`, `ListClients`, `GetClient`; semua mutasi butuh `client.manage` dan tercatat di log aktivitas (`updated`, `activated`/`deactivated`, `deleted`, `restored`) (T-10).
- Aturan domain `assertClientDeletable` + `ClientInUseError`: client yang masih punya project aktif tidak bisa dihapus; pilihan warna `CLIENT_COLORS` (T-10).
- Atom `Tabs` (shadcn/ui), molecules `ClientCodeBadge`/`ClientColorDot` dan `ClientFilters`, organisms `ClientTable` dan `ClientActions` (T-10).
- Test use case client, test integrasi `DrizzleClientRepository` (pencarian, hitung project aktif, soft delete, pulihkan), dan e2e tambah → ubah → nonaktifkan serta hapus → urungkan (T-10).

### Diubah

- `CreateClient` menerima PIC, email, telepon, warna, dan catatan; log client baru ikut mencatat isian tersebut dan status aktif (T-10).
- `Project` membawa `status`, dan `ProjectRepository.list` menerima filter `clientId`; `InMemoryStore` punya `addClient`/`addProject` (T-10).
- `FormField` menerima `id` khusus. Form client memakai id `client-*` karena halaman yang dibuka sebelumnya (misal Daftar) bisa masih tersimpan tersembunyi dengan id `field-name` yang sama, sehingga label tidak terhubung ke input yang benar (T-10).

## [0.9.0] - 2026-12-01

### Ditambahkan

- Halaman Pengaturan → Anggota (`/settings/members`): undang lewat email + role yang menghasilkan link untuk disalin (belum ada pengiriman email), daftar undangan tertunda dengan tombol batalkan, daftar anggota dengan ubah role, nonaktifkan, dan aktifkan lagi (T-09).
- Halaman terima undangan `/invite/[token]` (route group `(invite)`): menampilkan workspace, role, dan pengundang; tanpa sesi mengarah ke Daftar/Masuk lalu kembali ke undangan; email akun harus sama dengan email yang diundang (T-09).
- Use case `InviteMember`, `RevokeInvitation`, `GetInvitation`, `AcceptInvitation`, `ListMembers`, `ChangeMemberRole`, `SetMemberStatus`; port `InvitationTokens` (implementasi `CryptoInvitationTokens`: token 32 byte base64url, disimpan sebagai SHA-256) dan `Clock`; `DrizzleInvitationRepository` (T-09).
- Aturan domain: `domain/entities/invitation.ts` (berlaku 7 hari, `invitationState`, `assertAcceptable`) dan `memberChangeBlocker`/`assertMemberChange` di `member.ts` (hanya Owner yang mengatur Owner, Owner aktif terakhir tidak bisa dinonaktifkan/diturunkan, tidak bisa menonaktifkan diri sendiri), dengan error `MemberRuleError`, `InvitationUnavailableError`, `InvitationEmailMismatchError` (T-09).
- Log aktivitas jenis `member` dan `invitation` dengan aksi baru `revoked`, `joined`, `deactivated`, `activated` beserta kalimatnya, misal `Sari mengundang "budi@contoh.id" sebagai Admin` (T-09).
- `RequestContext.isOwner`; molecules `CopyLinkField` dan `DateText`; template `AuthCardLayout` dipakai bersama `(auth)` dan `(invite)` (T-09).
- Test unit domain dan use case anggota/undangan, test komponen `MemberItem`, test integrasi repository dengan database, dan e2e undang → bergabung di sesi lain → ubah role → nonaktifkan, serta link kedaluwarsa/dibatalkan/tidak dikenal (T-09).

### Diubah

- `MemberRepository` diperluas (`list`, `findById`, `findByUserId`, `findByEmail`, `countActiveOwners`, `update`); `InMemoryStore` menyimpan undangan lengkap dan menyediakan `FakeInvitationTokens`, `FakeClock`, `addInvitation` (T-09).
- `safeRedirectPath` menerima `/invite/<token>`, dan halaman Daftar membawa `next` dari link undangan sehingga user baru kembali ke undangan, bukan ke onboarding (T-09).

### Keamanan

- Token undangan hanya disimpan sebagai hash, tidak ikut log aktivitas, dan link lama otomatis dibatalkan saat email yang sama diundang ulang; satu link hanya bisa dipakai sekali (T-09).

## [0.8.0] - 2026-12-01

### Ditambahkan

- Halaman Pengaturan → Role (`/settings/roles`): tabel centang permission per role yang disimpan sekaligus, buat role custom, ganti nama, dan hapus role custom; kolom Owner terkunci (T-08).
- Use case `ListRoles`, `CreateRole`, `RenameRole`, `UpdateRolePermissions`, dan `DeleteRole` (permission `member.manage`); setiap perubahan role tercatat di log aktivitas dengan `entity_type = role` (T-08).
- Aturan role di domain: `isOwnerRole`, `assertPermissionsEditable` (Owner tidak bisa diubah), `assertRenamable` (nama role bawaan tetap), `assertDeletable` (role bawaan dan role yang dipakai anggota/undangan tertunda tidak bisa dihapus), dengan error `ProtectedRoleError` dan `RoleInUseError` (T-08).
- Filter project per permission: `ProjectVisibility` + `projectVisibility(ctx)`; tanpa `project.view_all` query project hanya mengembalikan project tempat user menjadi `project_member` (T-08).
- Halaman Project sederhana (`/projects`) dan menu Project di sidebar; use case `ListProjects` (T-08).
- Test permission setiap role bawaan per kode, test use case role dan visibilitas project, test komponen tabel role, test integrasi repository role/project, dan e2e matikan `project.view_all` untuk Member serta kelola role custom (T-08).

### Diubah

- `RoleRepository` dan `ProjectRepository` diperluas (`list`, `findById`, `usage`, dst.); `ProjectRepository.findById` kini menerima visibilitas, sehingga `CreateTask` menolak project yang tidak boleh dilihat user (T-08).
- `InMemoryStore.addWorkspace` membuat tiga role bawaan; tambahan `addMember` dan `contextOf` untuk test (T-08).

## [0.7.0] - 2026-12-01

### Ditambahkan

- Log aktivitas: port `ActivityLogger` dan `DrizzleActivityLogger` yang menulis di transaksi yang sama dengan mutasinya; IP dan user agent request disimpan di `metadata` (T-07).
- `domain/entities/activity.ts`: jenis data dan aksi yang sah, `diffChanges` (hanya field yang berubah, tanpa password/token), template kalimat `activitySummary`, dan `createActivityLog` (T-07).
- Pencatatan masuk/keluar lewat hook Better Auth `session.create.after` / `session.delete.after` di workspace aktif user (T-07).
- Halaman Aktivitas (`/activity`) dengan filter anggota, jenis data, aksi, dan rentang tanggal (WIB), dikelompokkan per hari, 30 per halaman; use case `ListActivity` dan `GetEntityHistory`, `DrizzleActivityLogRepository`, `MemberRepository.listUsers` (T-07).
- Organism `HistoryTab`, molecules `ActivityList`, `ActivityFilters`, `PaginationLinks`, atom `NativeSelect`; Pengaturan kini menampilkan Riwayat workspace (T-07).
- Test unit diff/summary dan use case Aktivitas, test komponen `HistoryTab`, test integrasi (mutasi gagal → log batal, log gagal → mutasi batal, filter, masuk/keluar lewat Better Auth), dan e2e ubah nama workspace + keluar/masuk tercatat di Aktivitas (T-07).

### Diubah

- `CreateWorkspace`, `RenameWorkspace`, `CreateClient`, `CreateProject`, dan `CreateTask` kini menulis log aktivitas (T-07).
- Tanpa permission `activity.view_all` (Member bawaan), halaman Aktivitas dan Riwayat hanya menampilkan aktivitas user sendiri (T-07).
- Instance Better Auth di-cache per modul, bukan di `globalThis`, agar perubahan konfigurasi langsung berlaku setelah hot reload `next dev` (T-07).

## [0.6.0] - 2026-11-30

### Ditambahkan

- Onboarding 3 langkah di route group `(onboarding)`: nama workspace (`/onboarding`) → client pertama (`/onboarding/client`) → project & tugas pertama (`/onboarding/project`); langkah 2 dan 3 bisa dilewati dan semuanya berakhir di Hari Ini (T-06).
- Use case `CreateWorkspace` (workspace + role bawaan Owner/Admin/Member + member Owner + `default_workspace_id` dalam satu transaksi), `ResolveRequestContext`, `RenameWorkspace`, `CreateClient`, `CreateProject`, `CreateTask`, dan `SetUpFirstProject` (T-06).
- `RequestContext` berisi `workspaceId`, `workspaceName`, `memberId`, `roleId`, `permissions`, `can()`, dan `require()`; `UserContext` untuk use case sebelum ada workspace (T-06).
- Kode permission di `domain/value-objects/permission.ts`, role bawaan `SYSTEM_ROLES` dan `effectivePermissions()` (Owner bawaan selalu punya semua permission) (T-06).
- `slugify`/`slugCandidate`, kode client otomatis dari nama (`PT Nusantara` → `NUSA`), dan `ConflictError` di domain (T-06).
- Repository Drizzle workspace, role, member, client, project, task; `UserPreferenceRepository` kini membaca/menyimpan `default_workspace_id` (T-06).
- Halaman Pengaturan → Workspace untuk mengubah nama workspace (permission `workspace.manage`); nama workspace tampil di sidebar (T-06).
- Molecules `FormAlert` dan `OnboardingSteps`, template `OnboardingLayout`, helper form `presentation/actions/form-state.ts`, dan pemetaan pesan `domain-message.ts` (T-06).
- Test unit domain (role, slug, kode client), use case dengan repository palsu di memori (termasuk bukti semua query memakai `workspace_id` dari konteks), test integrasi onboarding lengkap, dan e2e onboarding + ubah nama workspace (T-06).

### Diubah

- Daftar akun kini diarahkan ke `/onboarding`; halaman `(app)` dan server action mengarahkan user yang belum punya workspace ke onboarding (T-06).
- Use case What's New memakai `UserContext` (T-06).
- Seed demo membuat role bawaan dan keanggotaan Owner untuk user demo (T-06).
- Teardown e2e menghapus workspace milik user e2e sebelum user-nya; e2e memakai helper bersama `tests/e2e/helpers.ts` (T-06).

### Diperbaiki

- Halaman Masuk: isian email/kata sandi bisa hilang bila diketik sebelum parameter `next` selesai dibaca, karena seluruh form dipakai sebagai fallback `Suspense`; kini hanya input tersembunyi `next` yang ditunda (T-06).
- Dua orang yang membuat workspace dengan nama sama pada saat bersamaan tidak lagi gagal karena slug bentrok; slug berikutnya dipakai otomatis (T-06).

## [0.5.0] - 2026-11-30

### Ditambahkan

- Halaman What's New (`/whats-new`) dari `src/content/whats-new.ts`, dikelompokkan per versi dengan label Baru/Peningkatan/Perbaikan dan tanggal format Indonesia; molecule `WhatsNewEntryCard` (T-05).
- Titik merah di menu What's New bila versi terbaru lebih baru dari `user_preference.last_seen_version`; membuka halaman menandai sudah dibaca lewat server action + `refresh()` (T-05).
- `compareVersions`, `isAppVersion`, `hasUnseenVersion` di `domain/value-objects/app-version.ts` (T-05).
- Interface `UserPreferenceRepository`, implementasi `DrizzleUserPreferenceRepository` (upsert), use case `GetWhatsNewStatus` dan `MarkWhatsNewSeen` (tidak pernah menurunkan versi) (T-05).
- Entri What's New versi 0.2.0, 0.3.1, dan 0.5.0 sehingga isi lengkap 0.1.0–0.5.0 (T-05).
- Test unit perbandingan versi dan use case, test komponen, test integrasi repository, dan e2e badge muncul → hilang setelah dibuka (T-05).

### Diubah

- ESLint: `content` boleh import `domain` (test What's New memakai `compareVersions` dari domain) (T-05).
- architecture.md: pengecualian log aktivitas untuk penanda baca What's New dan bagian What's New (T-05).

## [0.4.0] - 2026-11-30

### Ditambahkan

- Atoms shadcn/ui: `Textarea`, `Checkbox`, `Badge`, `Avatar`, `Kbd`, `Spinner`, `Separator`, `DropdownMenu`, `AlertDialog`, `Sheet`, `Toaster` (sonner), plus atom `Icon` (pembungkus lucide dengan `aria-hidden`/label) (T-04).
- Molecules `StatusPill`, `PriorityBadge`, `SearchBox`, `EmptyState`, `ConfirmDialog` dengan label status/prioritas bahasa sehari-hari (T-04).
- Organisms `Sidebar` (8 menu, menu aktif lewat `usePathname` di dalam `Suspense`), `Header`, dan `UserMenu` (pilihan tema + Keluar) (T-04).
- Template `AppShell` (sidebar desktop, laci menu di HP, tautan "Langsung ke isi", footer versi dari `package.json`), `PageLayout`, dan `ComingSoonPage` (T-04).
- Tema terang/gelap/ikuti perangkat dengan `next-themes` (kelas `dark` di `<html>`, disimpan di browser) dan `AppProviders` di `presentation/providers` (T-04).
- Hook `useUndoToast` untuk toast 5 detik dengan tombol **Urungkan** (T-04).
- Halaman sementara Board, Kalender, Laporan, Client, Aktivitas, What's New, dan Pengaturan agar semua menu bisa dibuka (T-04).
- Token warna `success`, `warning`, `danger` (latar + teks) untuk status dan prioritas (T-04).
- Test render komponen, test kontras WCAG AA kedua tema (`tests/design/contrast.test.ts`), dan e2e sidebar/tema/menu HP (T-04).

### Diubah

- Semua halaman `(app)` memakai `AppShell`; halaman Hari Ini memakai `PageLayout` (T-04).
- Tombol Keluar pindah ke menu akun di kanan atas; organism `SignOutButton` dihapus (T-04).
- Warna `muted-foreground`, `destructive`, `input`, dan `ring` dipertegas agar lolos WCAG AA; `sidebar-primary` tema gelap jadi netral (T-04).

## [0.3.1] - 2026-11-30

### Keamanan

- Semua tabel di schema `public` kini memakai Row Level Security (`.enableRLS()`, migrasi `0002_enable_rls`). Sebelumnya tabel bisa dibaca dan diubah lewat Supabase Data API hanya dengan publishable key, termasuk `session` dan `account` (T-02).
- Migrasi `0003_revoke_data_api` mencabut semua hak role `anon` dan `authenticated` di schema `public`, termasuk untuk tabel yang dibuat nanti (T-02).
- Test `schema.test.ts` gagal bila ada tabel baru tanpa `.enableRLS()` (T-02).

## [0.3.0] - 2026-11-30

### Ditambahkan

- Autentikasi Better Auth email + kata sandi dengan adapter Drizzle (`provider: "pg"`) dan endpoint `/api/auth/*` (T-03).
- Tabel `session`, `account`, `verification` lewat migrasi `0001_auth_tables` (T-03).
- Baris `user_preference` dibuat otomatis untuk setiap user baru lewat `databaseHooks.user.create.after` (T-03).
- Halaman Masuk dan Daftar dengan validasi Zod dan pesan bahasa awam, tombol Keluar, serta halaman Hari Ini sementara (T-03).
- `src/proxy.ts` mengarahkan halaman non-publik tanpa cookie sesi ke `/login?next=...`; layout `(app)` memvalidasi sesi ke database (T-03).
- Port `AuthService`, tipe `RequestContext`, `AuthenticationError`, dan helper `getRequestContext()` untuk halaman dan server action (T-03).
- Atom `Input`, `Label` (shadcn) dan molecule `FormField` (T-03).
- Test unit, integrasi (daftar → preferensi dibuat, kata sandi salah ditolak), dan e2e daftar → masuk → keluar; teardown e2e menghapus user test (T-03).

### Diubah

- `loadLocalEnv()` dipindah ke `db/load-local-env.ts` agar akses filesystem tidak ikut ter-bundle ke aplikasi (T-03).
- Halaman awal menampilkan tombol Masuk dan Daftar (T-03).

### Keamanan

- Tujuan redirect setelah login hanya menerima path internal (mencegah open redirect) (T-03).
- Kata sandi disimpan sebagai hash oleh Better Auth; panjang 8–128 karakter (T-03).

## [0.2.0] - 2026-11-30

### Ditambahkan

- Skema Drizzle untuk semua tabel MVP di erd.md beserta CHECK constraint, foreign key, dan index; tabel inti `user` Better Auth ikut dibuat karena direferensikan tabel bisnis (T-02).
- Migrasi awal `0000_init.sql` dan `drizzle.config.ts` yang memakai `DIRECT_URL` (T-02).
- Koneksi database `createDatabase`/`getDb` (postgres-js, `prepare: false`) (T-02).
- Port `TransactionRunner` dan implementasi `DrizzleTransactionRunner` berbasis `AsyncLocalStorage`, plus helper `executor()` untuk repository (T-02).
- Konstanta nilai valid di domain: status task, prioritas, status project, member, undangan, data transfer, dan tema (T-02).
- Script `db:seed` (workspace demo, 2 client, 3 project, 10 task; aman dijalankan ulang) dan `db:studio` (T-02).
- Test integrasi database di `tests/integration` (dilewati bila `DATABASE_URL` kosong) (T-02).

### Diubah

- Vitest memuat `.env.local` sehingga test integrasi bisa memakai database dev (T-02).

## [0.1.0] - 2026-11-30

### Ditambahkan

- Kerangka project Next.js 16 (App Router) + TypeScript strict + Tailwind CSS 4 + shadcn/ui (Radix) (T-01).
- Struktur folder Clean Architecture `domain`/`application`/`infrastructure`/`presentation` dan Atomic Design sesuai architecture.md (T-01).
- Aturan ESLint batas lapisan (`eslint-plugin-boundaries` + `no-restricted-imports`) beserta test yang memastikan import terlarang ditolak (T-01).
- Prettier, Vitest + Testing Library, Playwright, dan script npm `dev`, `build`, `lint`, `typecheck`, `test`, `test:e2e`, `db:generate`, `db:migrate` (T-01).
- Error domain dasar `DomainError`, `NotFoundError`, `ForbiddenError` (T-01).
- `src/content/whats-new.ts` dengan tipe `WhatsNewEntry`, `.env.example`, dan halaman awal (T-01).
