# ERD — TaskFlow (MVP)

Per 30-11-2026 · Database: Supabase PostgreSQL · ORM: Drizzle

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
        text entity_type "task | project | client | member | role | ..."
        text entity_id
        text action "created | updated | deleted | restored | status_changed | ..."
        text summary "kalimat siap tampil"
        jsonb changes "field: before, after"
        jsonb metadata "ip, user_agent, request_id"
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

Tabel `session`, `account`, dan `verification` dibuat dan dikelola Better Auth; kolomnya mengikuti dokumentasi Better Auth dan tidak diubah manual.

## Catatan desain

| Topik | Keputusan |
| --- | --- |
| Primary key | `uuid` (`gen_random_uuid()`); tabel Better Auth memakai `text` sesuai bawaannya |
| Waktu | Selalu `timestamptz` (UTC); tampilan dikonversi ke Asia/Jakarta |
| Soft delete | `deleted_at` di client, project, task. Query default menyaring `deleted_at IS NULL` |
| Status & prioritas | Disimpan sebagai `text` / `smallint` dengan `CHECK` constraint; nilai valid didefinisikan di domain |
| Permission | `role.permissions` berisi kode seperti `task.create`, `project.view_all`; daftar kode ada di domain, bukan di database |
| Urutan board | `position` bertipe `double precision` agar drag & drop cukup mengubah satu baris |
| Log aktivitas | Hanya insert, tidak pernah di-update/dihapus oleh aplikasi. `changes` hanya menyimpan field yang berubah |
| Laporan harian | Diambil dari `activity_log` dengan `action = 'status_changed'` dan `entity_type = 'task'` |
| What's New | Tidak ada tabel; isi dari `src/content/whats-new.ts`, status baca di `user_preference.last_seen_version` |
| Cascade | Hapus workspace → hapus semua isinya. Hapus task (hard delete) → hapus checklist & task_label. Client/project tidak bisa di-hard delete bila masih punya task |

## Index penting

| Tabel | Index | Untuk |
| --- | --- | --- |
| member | unique (workspace_id, user_id) | Satu user satu keanggotaan per workspace |
| client | unique (workspace_id, code) | Kode klien di quick add |
| project | unique (workspace_id, slug); (workspace_id, client_id) | URL project, filter per klien |
| project_alias | unique (workspace_id, alias) | Import list.txt dan quick add |
| task | (workspace_id, status, deleted_at); (workspace_id, due_date); (project_id, position); (assignee_id) | Hari Ini, kalender, board, filter |
| activity_log | (workspace_id, created_at desc); (entity_type, entity_id, created_at desc); (actor_id, created_at desc) | Halaman Aktivitas, tab Riwayat, laporan |
| label | unique (workspace_id, name) | |

## Fase 2 (belum di MVP)

Tabel yang direncanakan menyusul: `contact` (orang yang ditunggu saat task Blocked), `release_check` (stage/prod per task/project), `note` (MOM & catatan project), kolom `blocked_reason` dan `waiting_contact_id` di `task`.
