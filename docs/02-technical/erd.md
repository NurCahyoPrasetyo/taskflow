# ERD — TaskFlow (MVP)

Per 01-12-2026 · Database: Supabase PostgreSQL · ORM: Drizzle

Semua data bisnis berada di bawah satu **workspace**; setiap tabel bisnis punya `workspace_id` sehingga query, permission, export, dan import selalu dibatasi per workspace.

## Diagram

```mermaid
erDiagram
    user ||--o{ session : "punya"
    user ||--o{ account : "punya"
    user ||--|| user_preference : "punya"
    user ||--o{ member : "bergabung"
    user ||--o{ workspace : "owner"

    workspace ||--o{ member : "berisi"
    workspace ||--o{ role : "punya"
    workspace ||--o{ invitation : "mengirim"
    workspace ||--o{ client : "punya"
    workspace ||--o{ project : "punya"
    workspace ||--o{ label : "punya"
    workspace ||--o{ task : "punya"
    workspace ||--o{ activity_log : "mencatat"
    workspace ||--o{ data_transfer : "riwayat"

    role ||--o{ member : "dipakai"
    role ||--o{ invitation : "ditawarkan"

    client ||--o{ project : "memiliki"
    project ||--o{ project_alias : "alias"
    project ||--o{ project_member : "anggota"
    user ||--o{ project_member : "ditugaskan"
    project ||--o{ task : "berisi"

    task ||--o{ task_checklist_item : "checklist"
    task ||--o{ task_label : "dilabeli"
    label ||--o{ task_label : "dipakai"
    user ||--o{ task : "assignee"
    user ||--o{ activity_log : "actor"

    user {
        text id PK "Better Auth"
        text name
        text email UK
        boolean email_verified
        text image
        timestamptz created_at
        timestamptz updated_at
    }
    user_preference {
        text user_id PK, FK
        uuid default_workspace_id FK
        text last_seen_version "What's New"
        text theme "light | dark | system"
        timestamptz updated_at
    }
    workspace {
        uuid id PK
        text name
        text slug UK
        text owner_id FK
        timestamptz created_at
        timestamptz updated_at
    }
    role {
        uuid id PK
        uuid workspace_id FK
        text name
        text_array permissions
        boolean is_system "Owner/Admin/Member"
        timestamptz created_at
        timestamptz updated_at
    }
    member {
        uuid id PK
        uuid workspace_id FK
        text user_id FK
        uuid role_id FK
        text status "active | inactive"
        timestamptz joined_at
    }
    invitation {
        uuid id PK
        uuid workspace_id FK
        text email
        uuid role_id FK
        text token_hash UK
        text status "pending | accepted | revoked | expired"
        text invited_by FK
        timestamptz expires_at
        timestamptz created_at
    }
    client {
        uuid id PK
        uuid workspace_id FK
        text code "unik per workspace"
        text name
        text pic_name
        text email
        text phone
        text color
        boolean is_active
        text notes
        text created_by FK
        timestamptz created_at
        timestamptz updated_at
        timestamptz deleted_at
    }
    project {
        uuid id PK
        uuid workspace_id FK
        uuid client_id FK
        text name
        text slug "unik per workspace"
        text description
        text status "active | archived"
        text color
        text repo_url
        text stage_url
        text prod_url
        text created_by FK
        timestamptz created_at
        timestamptz updated_at
        timestamptz deleted_at
    }
    project_alias {
        uuid id PK
        uuid workspace_id FK
        uuid project_id FK
        text alias "unik per workspace, lowercase"
    }
    project_member {
        uuid project_id PK, FK
        text user_id PK, FK
        timestamptz added_at
    }
    task {
        uuid id PK
        uuid workspace_id FK
        uuid project_id FK
        text title
        text description "markdown"
        text status "todo | in_progress | blocked | done | dropped"
        smallint priority "0-4, P0 paling tinggi"
        date due_date
        double position "urutan di board"
        text assignee_id FK
        text created_by FK
        timestamptz started_at
        timestamptz completed_at
        timestamptz created_at
        timestamptz updated_at
        timestamptz deleted_at
    }
    task_checklist_item {
        uuid id PK
        uuid task_id FK
        text title
        boolean is_done
        double position
        timestamptz created_at
        timestamptz updated_at
    }
    label {
        uuid id PK
        uuid workspace_id FK
        text name "unik per workspace"
        text color
    }
    task_label {
        uuid task_id PK, FK
        uuid label_id PK, FK
    }
    activity_log {
        uuid id PK
        uuid workspace_id FK
        text actor_id FK "null bila sistem"
        text entity_type "workspace | client | project | task | user | role | member | invitation | label"
        text entity_id
        text action "created | updated | deleted | restored | status_changed | logged_in | logged_out | revoked | joined | deactivated | activated | archived | member_added | member_removed"
        text summary "kalimat siap tampil"
        jsonb changes "field: before, after"
        jsonb metadata "ip, userAgent"
        timestamptz created_at
    }
    data_transfer {
        uuid id PK
        uuid workspace_id FK
        text type "export | import"
        text status "pending | success | failed"
        text file_name
        text format_version
        text app_version
        jsonb counts "jumlah per jenis data"
        text error
        text created_by FK
        timestamptz created_at
        timestamptz finished_at
    }
```

Tabel `user` dibuat di T-02 (kolom inti Better Auth) karena banyak tabel bisnis mereferensikannya. Tabel `session`, `account`, dan `verification` ditambahkan di T-03 (migrasi `0001_auth_tables`); kolomnya mengikuti skema bawaan Better Auth 1.x dan tidak diubah manual:

| Tabel | Kolom | Catatan |
| --- | --- | --- |
| session | id, expires_at, token (unique), ip_address, user_agent, user_id (FK cascade), created_at, updated_at | Satu baris per sesi login; berlaku 30 hari, diperpanjang saat aktif |
| account | id, account_id, provider_id, user_id (FK cascade), access_token, refresh_token, id_token, access_token_expires_at, refresh_token_expires_at, scope, password, created_at, updated_at | Login email memakai `provider_id = credential`; `password` berisi hash, tidak pernah ikut export atau log |
| verification | id, identifier, value, expires_at, created_at, updated_at | Token verifikasi/reset (belum dipakai di MVP) |

Baris `user_preference` dibuat otomatis lewat hook Better Auth `databaseHooks.user.create.after` setiap ada user baru.

Workspace dibuat saat onboarding (T-06) bersama tiga baris `role` bawaan (`Owner`, `Admin`, `Member`, `is_system = true`) dan satu baris `member` Owner untuk pembuatnya; `user_preference.default_workspace_id` diisi workspace tersebut. Isi `role.permissions` bawaan mengikuti `SYSTEM_ROLES` di `src/domain/entities/role.ts`. Seed demo memakai pola yang sama.

Skema di kode: `src/infrastructure/db/schema.ts`; migrasi: `src/infrastructure/db/migrations`.

## Catatan desain

| Topik | Keputusan |
| --- | --- |
| Primary key | `uuid` (`gen_random_uuid()`); tabel Better Auth memakai `text` sesuai bawaannya |
| Row Level Security | Aktif di semua tabel tanpa policy, dan hak `anon`/`authenticated` dicabut: database hanya diakses aplikasi lewat role `postgres`, tidak lewat Supabase Data API. Tabel baru wajib `.enableRLS()` |
| Waktu | Selalu `timestamptz` (UTC); tampilan dikonversi ke Asia/Jakarta |
| Soft delete | `deleted_at` di client, project, task. Query default menyaring `deleted_at IS NULL`. Client dengan project aktif (`status = active`, belum dihapus) tidak bisa dihapus; nonaktif (`is_active = false`) berbeda dengan hapus |
| Status & prioritas | Disimpan sebagai `text` / `smallint` dengan `CHECK` constraint; nilai valid didefinisikan di domain |
| Permission | `role.permissions` berisi kode seperti `task.create`, `project.view_all`; daftar kode ada di domain, bukan di database. Nama role unik per workspace (index) dan dicek aplikasi tanpa beda huruf besar/kecil |
| Undangan | `email` disimpan huruf kecil; `token_hash` = SHA-256 token acak di link (token asli tidak disimpan). Berlaku 7 hari (`expires_at`); `pending` yang lewat waktunya dihitung kedaluwarsa oleh aplikasi saat dibaca, status `expired` tidak ditulis. Diterima/dibatalkan lewat update bersyarat `status = 'pending'` sehingga link sekali pakai. Mengundang ulang email yang sama membatalkan undangan tertunda sebelumnya |
| Anggota nonaktif | `member.status = inactive`: baris tetap (riwayat dan tugas utuh) tetapi tidak dihitung sebagai keanggotaan aktif; menerima undangan baru mengaktifkan baris yang sama. Minimal satu anggota aktif ber-role Owner bawaan per workspace dijaga aplikasi |
| Hapus role | Hanya role custom (`is_system = false`) yang tidak dipakai `member` maupun `invitation` berstatus `pending`; undangan lama yang menunjuk role itu ikut dihapus aplikasi karena FK `invitation.role_id` menahan penghapusan |
| Visibilitas project | Tanpa `project.view_all`, query project/task hanya mengambil project yang punya baris `project_member` untuk user tersebut |
| Alias project | Disimpan huruf kecil dengan spasi dirapikan (`normalizeProjectAlias`), jadi unik per workspace tanpa beda huruf besar/kecil. Baris alias project yang di-soft delete tetap ada (alias tetap miliknya sampai dipulihkan); mengubah alias mengganti semua baris alias project tersebut |
| Urutan board | `position` bertipe `double precision` agar drag & drop cukup mengubah satu baris |
| Log aktivitas | Hanya insert, tidak pernah di-update/dihapus oleh aplikasi. `changes` hanya menyimpan field yang berubah (null bila tidak ada), tanpa field sensitif. Nilai `entity_type`/`action` tidak diberi CHECK constraint agar task berikutnya bisa menambah jenis tanpa migrasi; nilai sah ada di `src/domain/entities/activity.ts`. Masuk/keluar dicatat dengan `entity_type = user` |
| Laporan harian | Diambil dari `activity_log` dengan `action = 'status_changed'` dan `entity_type = 'task'`. `changes` log ini memuat `status` (dan `startedAt`/`completedAt` bila berubah) sebelum/sesudah. `created_at` diisi `clock_timestamp()` oleh aplikasi sehingga log dalam satu transaksi tetap berurutan |
| Waktu tugas | `started_at` diisi sekali saat tugas pertama kali Dikerjakan/Selesai dan tetap terisi walaupun tugas kembali ke Belum mulai (dasar "tertunda X hari"); `completed_at` diisi saat Selesai dan dikosongkan saat tugas dibuka lagi. Aturan pindah status ada di `src/domain/entities/task.ts` |
| Label | Nama unik per workspace; index `label_workspace_name_idx` membedakan huruf besar/kecil, jadi aplikasi mengecek tanpa beda huruf besar/kecil sebelum menyimpan. Hapus label = hard delete, `task_label` ikut terhapus (cascade) |
| What's New | Tidak ada tabel; isi dari `src/content/whats-new.ts`, status baca di `user_preference.last_seen_version` |
| Cascade | Hapus workspace → hapus semua isinya. Hapus task (hard delete) → hapus checklist & task_label. Client tidak bisa di-hard delete bila masih punya project; project tidak bisa di-hard delete bila masih punya task (FK `no action`, bukan `restrict`, agar cascade dari workspace tetap jalan) |
| Hapus user | `member`, `project_member`, `user_preference` ikut terhapus; `task.assignee_id` dan `activity_log.actor_id` menjadi null; kolom `created_by`/`owner_id`/`invited_by` menahan penghapusan |
| CHECK constraint | `task.status`, `task.priority` (0–4), `project.status`, `member.status`, `invitation.status`, `data_transfer.type`/`status`, `user_preference.theme`, dan `project_alias.alias` harus lowercase. Nilai diambil dari `src/domain/value-objects` |
| Nilai bawaan | `task.status = todo`, `task.priority = 2`, `project.status = active`, `member.status = active`, `invitation.status = pending`, `data_transfer.status = pending`, `user_preference.theme = system`, `role.permissions = {}` |

## Index penting

| Tabel | Index | Untuk |
| --- | --- | --- |
| member | unique (workspace_id, user_id) | Satu user satu keanggotaan per workspace |
| client | unique (workspace_id, code) | Kode klien di quick add; client yang dihapus tetap memegang kodenya agar bisa dipulihkan |
| project | unique (workspace_id, slug); (workspace_id, client_id) | URL project, filter per klien |
| project_alias | unique (workspace_id, alias) | Import list.txt dan quick add |
| task | (workspace_id, status, deleted_at); (workspace_id, due_date); (project_id, position); (assignee_id) | Hari Ini, kalender, board, filter |
| activity_log | (workspace_id, created_at desc); (entity_type, entity_id, created_at desc); (actor_id, created_at desc) | Halaman Aktivitas, tab Riwayat, laporan |
| label | unique (workspace_id, name) | |
| role | unique (workspace_id, name) | Nama role tidak dobel dalam satu workspace |
| invitation | unique (token_hash); (workspace_id, email) | Buka link undangan, cek undangan tertunda |
| task_checklist_item | (task_id, position) | Urutan checklist |
| data_transfer | (workspace_id, created_at desc) | Riwayat export/import |
| session, account | (user_id); session unique (token) | Cek sesi tiap request, hapus akun |
| verification | (identifier) | Cari token verifikasi |
| member, project_alias, project_member, task_label | index pada FK (`role_id`, `project_id`, `user_id`, `label_id`) | Join dan cek sebelum hapus |

## Fase 2 (belum di MVP)

Tabel yang direncanakan menyusul: `contact` (orang yang ditunggu saat task Blocked), `release_check` (stage/prod per task/project), `note` (MOM & catatan project), kolom `blocked_reason` dan `waiting_contact_id` di `task`.
