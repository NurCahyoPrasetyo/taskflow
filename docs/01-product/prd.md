# PRD — TaskFlow: Aplikasi Manajemen Task Pribadi

30-11-2026 · Status: Draft (brainstorm)

## Ringkasan eksekutif

- **Apa**: web app manajemen task pribadi pengganti `list.txt`, terinspirasi Trello (board) dan Asana (list, My Tasks).
- **Masalah utama**: task Pending disalin manual setiap hari, nama project tidak konsisten, laporan harian ditulis ulang.
- **Solusi inti**: task tersimpan sekali dan statusnya berubah sampai selesai; laporan harian Done / On Progress / Pending dibuat otomatis.
- **Pengguna**: developer multi-klien, tetapi tampilan dirancang sederhana agar orang awam juga langsung paham.
- **MVP**: login + role yang bisa diatur, master data Client, Project/Task, quick add, halaman Hari Ini, List, Board, Kalender, laporan harian, log aktivitas, What's New, export/import data, import list.txt.
- **Stack**: Next.js + TypeScript di Vercel, Supabase PostgreSQL + Drizzle, Better Auth, Clean Architecture, Atomic Design, Tailwind + shadcn/ui. Semua di paket gratis.
- **Sukses bila**: dipakai setiap hari kerja selama 4 minggu dan list.txt tidak lagi diperbarui.

## Ringkasan & latar belakang

TaskFlow adalah web app manajemen task pribadi yang menggantikan log harian `list.txt`: satu tempat untuk semua task lintas klien dan project, dengan status yang terbawa otomatis dari hari ke hari dan laporan harian yang dihasilkan sendiri.

Saat ini semua pekerjaan dicatat di satu file teks (~2.200 baris, Juli–November 2026). Setiap hari dibuat blok baru `#dd-mm-yyyy` berisi tiga bagian: Done, On Progress, Pending, dikelompokkan per project.

Masalah yang terlihat dari file tersebut:

| Masalah | Contoh nyata di list.txt | Dampak |
| --- | --- | --- |
| Task Pending disalin ulang manual setiap hari | "TrophyDry – Memperbaiki alur Cart dan Pemesanan" muncul di hampir setiap entri sejak September | Duplikasi besar, file membengkak, sulit tahu sudah berapa lama tertunda |
| Nama project tidak konsisten | Boos / BOSS - catalog / Boss-category / Boos-category; Procure-sig / PROCURE SIGN / PO | Tidak bisa filter atau rekap per project |
| Format berubah-ubah | Format lama pakai `##Project` + tag `[Done]`, `[Pendding - P3]`, `[Drop]`; format baru pakai bagian Done/On Progress/Pending | Data lama dan baru sulit digabung |
| Prioritas tidak konsisten | P0–P4 hanya muncul di sebagian entri | Sulit menentukan apa yang dikerjakan dulu |
| Langkah deploy bercampur dengan task | "UP stage", "UP prod", "Up to Prod PWA" ditulis sebagai bullet | Status rilis per environment tidak terlihat |
| Info sensitif tercampur | Ada URL staging beserta email dan password di entri 01-10-2026 | Risiko kebocoran bila file dibagikan |
| Tidak ada relasi ke klien dan rekan | Klien (Sarfat, OZY, Discofrog, TrophyDry, Spectra) dan rekan (Rizaldi, Tatang, Kayra, Cici) hanya disebut di teks | Tidak bisa rekap per klien atau tahu siapa yang ditunggu |

Yang perlu dipertahankan: kecepatan menulis (cukup ketik), pengelompokan per project, dan ringkasan harian Done / On Progress / Pending yang sudah jadi kebiasaan.

## Tujuan, non-tujuan & metrik

Tujuan utama: mencatat task secepat menulis di list.txt, tanpa pernah menyalin ulang task yang belum selesai.

**Tujuan**

- Satu sumber kebenaran untuk semua task lintas klien dan project.
- Task tetap hidup sampai selesai: status berubah, bukan disalin ke hari berikutnya.
- Laporan harian (format Done / On Progress / Pending) dibuat otomatis dan bisa di-copy untuk dikirim ke atasan atau klien.
- Bisa melihat "berapa lama task ini tertunda" dan "apa saja yang dikerjakan minggu ini per klien".
- Data lama di list.txt bisa diimpor.

**Non-tujuan (untuk MVP)**

- Kolaborasi tim penuh seperti Asana (assign ke banyak orang, permission kompleks).
- Time tracking detail per menit, invoicing, atau integrasi billing.
- Aplikasi mobile native; cukup web responsif + PWA.
- Penyimpanan password atau credential (lihat Pertanyaan terbuka).

**Metrik keberhasilan**

| Metrik | Target |
| --- | --- |
| Waktu menambah satu task | ≤ 5 detik (satu baris input atau shortcut) |
| Waktu membuat laporan harian | ≤ 10 detik (satu klik copy) |
| Task yang disalin manual antar hari | 0 |
| Pemakaian | Dipakai setiap hari kerja selama 4 minggu berturut-turut, list.txt tidak lagi diperbarui |

## Persona & use case

Pengguna utama adalah satu developer freelance/agency yang memegang 8–10 project aktif untuk beberapa klien sekaligus.

**Persona: Developer multi-klien**

- Mengerjakan fitur, bug fix, dan deploy (stage/prod) untuk klien seperti Sarfat, OZY, Discofrog, TrophyDry, Spectra.
- Satu klien bisa punya beberapa project (Sarfat: Procure-sign, Inventory-flow, Inventory-flow-late, Landing).
- Sering bergantung pada orang lain: menunggu API key, review kode rekan, aset UI dari desainer.
- Perlu melapor progres harian dan membuat MOM meeting.

**Use case utama**

1. Pagi hari: buka "Today", lihat task On Progress dan Pending yang terbawa dari kemarin, pilih fokus hari ini.
2. Saat ada permintaan baru (chat klien, meeting): tambah task cepat ke project yang tepat, beri prioritas P0–P4.
3. Saat bekerja: pindah status task (Todo → On Progress → Done) lewat drag di board atau satu klik di list.
4. Saat deploy: centang checklist rilis per environment (stage, prod) pada task atau project.
5. Saat terhambat: tandai task "Blocked" dengan alasan ("butuh API_KEY Resend") dan siapa yang ditunggu.
6. Sore hari: klik "Generate laporan harian", copy teks Done / On Progress / Pending, kirim.
7. Akhir minggu/bulan: lihat rekap per klien untuk evaluasi atau penagihan.

## Model data

Strukturnya Klien → Project → Task → Subtask; laporan harian bukan data yang ditulis, melainkan hasil query dari riwayat status task.

| Entitas | Field utama | Catatan |
| --- | --- | --- |
| Workspace | nama, owner_id | Satu workspace di awal; semua data lain punya workspace_id agar siap dipakai tim |
| User & Member | user (dari Better Auth), member: workspace_id, user_id, role_id | Satu user punya satu role per workspace |
| Role | workspace_id, nama, daftar permission, bawaan (ya/tidak) | Role bawaan: Owner, Admin, Member. Admin bisa ubah permission role dan membuat role baru (contoh: Viewer) |
| Project member | project_id, user_id | Dipakai bila role tidak punya permission "lihat semua project" |
| Client (master data) | kode singkat, nama, nama PIC, email, telepon, warna, status aktif, catatan | Sarfat, OZY, Discofrog, TrophyDry, Spectra, Ciptaka, Internal. Kode singkat dipakai di quick add |
| Project | client_id, nama, alias, status (aktif/arsip), repo URL, URL stage/prod | Alias menyatukan nama lama (Boos, BOSS, Boss-category → BOSS - catalog) |
| Task | project_id, judul, deskripsi (markdown), status, prioritas P0–P4, due date, label, created_at, done_at | Satu task hidup terus sampai Done atau Dropped |
| Subtask / checklist | task_id, judul, selesai (ya/tidak), urutan | Untuk poin-poin bullet di bawah satu task |
| Status | Todo, On Progress, Blocked, Done, Dropped | Label di UI: Belum mulai, Dikerjakan, Tertahan, Selesai, Dibatalkan. Pending di list.txt = Todo atau Blocked |
| Label | nama, warna | Contoh: bug, feature, deploy, security, UI/UX, test |
| Release checklist | task_id/project_id, environment (stage/prod), tanggal, catatan | Menggantikan bullet "UP stage" / "UP prod" |
| Activity log | actor, entitas, id entitas, aksi, perubahan (sebelum/sesudah), waktu | Mencatat semua CRUD dan kejadian penting; juga sumber laporan harian dan "tertunda sejak" |
| What's New | versi, tanggal, judul, daftar perubahan (bahasa awam) | Disimpan sebagai file konten di kode, bukan tabel; user menyimpan versi terakhir yang sudah dibaca |
| Data transfer | jenis (export/import), status, jumlah data, file, oleh siapa | Riwayat export/import untuk backup |
| Person (kontak) | nama, peran | Rizaldi, Tatang, Kayra, Cici; dipakai untuk "menunggu siapa", bukan akun login |
| Note | project_id, isi markdown, tanggal | MOM meeting, catatan teknis; tanpa credential |

Aturan laporan harian untuk tanggal D:

- **Done**: task yang berpindah ke Done pada tanggal D.
- **On Progress**: task berstatus On Progress di akhir tanggal D.
- **Pending**: task Todo atau Blocked yang sudah dimulai sebelumnya, beserta umurnya (contoh: "tertunda 70 hari").

Skema lengkap, relasi, dan index ada di [erd.md](../02-technical/erd.md).

## Log aktivitas, What's New & Export/Import

Tiga fitur ini wajib ada di MVP karena Supabase Free tidak menyediakan backup yang bisa diunduh, dan tim perlu tahu siapa mengubah apa.

**Log aktivitas (audit log)**

- Semua perubahan data dicatat otomatis: create, update, delete, restore, pindah status, ubah role, undang anggota, login, export, import.
- Yang disimpan: siapa, kapan, entitas apa, aksi apa, dan field yang berubah (nilai sebelum → sesudah). Password dan token tidak pernah dicatat.
- Dicatat di lapisan application dalam transaksi yang sama dengan perubahan datanya, jadi tidak ada perubahan yang lolos tanpa log.
- Tampilan: halaman **Aktivitas** (filter anggota, entitas, aksi, tanggal) dan tab **Riwayat** di detail task, project, dan client.
- Kalimat dibuat mudah dibaca: "Cahyo memindahkan *Fix PDF spec* dari Dikerjakan ke Selesai".
- Data dihapus memakai soft delete (`deleted_at`), sehingga bisa dipulihkan dan riwayatnya tetap utuh.

**What's New & Changelog**

- **What's New** (untuk pengguna): halaman berisi daftar versi dan perubahan dalam bahasa awam, dengan badge titik merah di menu bila ada versi yang belum dibaca. Isi diambil dari `src/content/whats-new.ts`.
- **CHANGELOG.md** (untuk developer): catatan teknis di root repo, format Keep a Changelog + Semantic Versioning.
- Setiap task yang selesai wajib menambah entri di keduanya dan menaikkan versi; aturannya di [conventions.md](../03-guides/conventions.md).

**Export & Import data (backup mandiri)**

- **Export**: satu klik menghasilkan file JSON berisi seluruh data workspace (client, project, task, checklist, label, anggota & role, log aktivitas), plus info `format_version` dan `app_version`.
- **Import**: unggah file export → validasi → pratinjau jumlah data per jenis → pulihkan ke workspace baru (MVP). Mode gabung ke workspace yang ada menyusul di Fase 2.
- Data akun (password, sesi) tidak ikut diexport; anggota dicocokkan lewat email.
- Batas body request/response Vercel Functions sekitar 4,5 MB, jadi export dikirim secara streaming dan import dikirim bertahap per jenis data dari browser.
- Hanya role dengan permission "Import / export data" yang bisa melakukannya, dan setiap export/import tercatat di log aktivitas dan riwayat data transfer.
- Ditambah backup otomatis harian `pg_dump` lewat GitHub Actions (lihat [setup-database.md](../03-guides/setup-database.md)).

## Role & permission

Akses ditentukan oleh permission pada role, bukan nama role; Admin mengatur permission lewat tabel centang di Settings tanpa ubah kode.

Permission default role bawaan (bisa diubah, kecuali Owner):

| Permission | Owner | Admin | Member |
| --- | --- | --- | --- |
| Ubah pengaturan workspace (nama) | ✓ | ✓ | |
| Kelola anggota & role | ✓ | ✓ | |
| Kelola master data Client | ✓ | ✓ | |
| Buat & kelola Project | ✓ | ✓ | |
| Lihat semua project di workspace | ✓ | ✓ | ✓ (bisa dimatikan) |
| Buat & ubah task | ✓ | ✓ | ✓ |
| Hapus task milik orang lain | ✓ | ✓ | |
| Lihat laporan semua anggota | ✓ | ✓ | |
| Import / export data | ✓ | ✓ | |
| Lihat log aktivitas semua anggota | ✓ | ✓ | Hanya aktivitas sendiri |

Aturan:

- Bila "Lihat semua project" dimatikan, anggota hanya melihat project tempat ia ditambahkan sebagai project member.
- Owner selalu punya semua permission dan tidak bisa dihapus; minimal satu Owner per workspace.
- Pengaturan → Anggota: undang lewat email + role menghasilkan link yang disalin admin dan dikirim sendiri (WhatsApp/email; pengiriman email otomatis menyusul). Link berlaku 7 hari, sekali pakai, bisa dibatalkan, dan mengundang ulang email yang sama membatalkan link lama. Yang diundang harus daftar/masuk dengan email yang diundang.
- Hanya Owner yang bisa mengundang sebagai Owner, menjadikan anggota Owner, atau mengubah/menonaktifkan Owner. Owner aktif terakhir tidak bisa diturunkan atau dinonaktifkan, dan anggota tidak bisa menonaktifkan dirinya sendiri.
- Anggota yang dinonaktifkan tidak bisa membuka workspace, tetapi tugas dan riwayatnya tetap; ia bisa diaktifkan lagi atau diundang ulang.
- MVP: satu akun hanya di satu workspace (belum ada pindah workspace), jadi undangan ditolak bila akun sudah aktif di workspace lain.
- Pengaturan → Role: tabel centang permission per role (Owner terkunci), tambah role sendiri (mulai tanpa akses), ganti nama dan hapus role buatan sendiri. Nama role bawaan (Owner, Admin, Member) tetap dan tidak bisa dihapus; role yang masih dipakai anggota atau undangan tertunda tidak bisa dihapus. Semua anggota bisa melihat tabel; yang mengubah butuh "Kelola anggota & role".
- Tugas buatan sendiri boleh dihapus dengan "Buat & ubah task"; tugas buatan orang lain butuh "Hapus task milik orang lain". Hapus tugas bisa diurungkan.
- Label dipakai semua anggota di tugas; menambah, mengubah, dan menghapus label (Pengaturan → Label) butuh "Ubah pengaturan workspace".
- Pengecekan permission dilakukan di use case (lapisan application), bukan hanya disembunyikan di UI.
- Better Auth hanya dipakai untuk akun dan sesi (user, session, account, verification). Workspace, member, role, permission, dan undangan dibuat sendiri agar role dinamis bisa diatur penuh.

## Fitur: MVP vs fase berikutnya

MVP fokus pada tiga hal: input cepat, status yang terbawa otomatis, dan laporan harian; fitur ala Trello/Asana lainnya menyusul.

| Fitur | Fase | Mirip dengan | Alasan |
| --- | --- | --- | --- |
| Master data Client: tambah, ubah, nonaktifkan, hapus (bisa diurungkan; ditolak bila masih ada project aktif), cari | MVP | — | Dasar rekap per klien |
| CRUD Project (+ alias unik per workspace tanpa beda huruf besar/kecil, arsip, hapus yang bisa diurungkan, anggota project) | MVP | Asana Projects | Dasar pengelompokan |
| Role management: undang user, role bawaan + permission yang bisa diatur (tabel centang), tambahkan anggota ke project | MVP | Asana / Jira | Akses bisa diatur tanpa ubah kode |
| Kalender bulanan/mingguan: task tampil di due date, klik tanggal untuk tambah task | MVP | Asana Calendar | Melihat beban kerja dan tenggat |
| CRUD Task, subtask/checklist, prioritas P0–P4, label, due date | MVP | Trello card | Inti aplikasi |
| Quick add: satu baris teks, contoh `bsc fix pdf spec size !p1 #bug @besok`, di bar atas semua halaman (shortcut N) dengan pratinjau sebelum disimpan. Project tidak dikenali → pilih dari daftar; label yang belum ada dibuat otomatis bila user boleh mengelola workspace, selain itu dilewati; `@dd-mm` = tanggal terdekat mulai hari ini | MVP | Todoist | Secepat menulis di list.txt |
| View "Today": On Progress + Pending + jatuh tempo, dikelompokkan per project | MVP | Asana My Tasks | Pengganti blok harian |
| View List per project dengan filter status/prioritas/label | MVP | Asana List | Navigasi utama |
| View Board (kanban) per status, drag & drop | MVP | Trello | Visual progres |
| Log aktivitas semua CRUD & kejadian penting + halaman Aktivitas + tab Riwayat | MVP | Asana activity | Audit tim dan sumber laporan |
| What's New (halaman + badge) & CHANGELOG.md | MVP | Linear changelog | Pengguna tahu ada fitur baru |
| Export seluruh data ke JSON & import untuk pemulihan | MVP | Trello export | Backup mandiri karena Supabase Free tanpa backup unduhan |
| Generate laporan harian (Done / On Progress / Pending) + copy teks | MVP | — | Kebiasaan yang sudah ada |
| Import list.txt (parser format lama dan baru) | MVP | — | Data Juli–Nov 2026 tidak hilang |
| Pencarian global (Ctrl+K) | MVP | Linear | Cari task lama dengan cepat |
| Login & akun (Better Auth, email + password) | MVP | — | Data pribadi terlindungi |
| Onboarding 3 langkah + empty state yang membimbing | MVP | Trello | Pengguna awam langsung paham |
| Urungkan (undo) lewat toast setelah hapus/pindah status | MVP | Gmail | Aman dari salah klik |
| Indikator "tertunda X hari" dan "terlambat" pada task | MVP | — | Masalah TrophyDry yang tertunda berbulan-bulan langsung terlihat |
| Status Blocked + alasan + menunggu siapa | Fase 2 | Linear | Pending yang "butuh API_KEY" terlihat jelas |
| Release checklist per environment (stage/prod) | Fase 2 | — | Rapikan bullet "UP prod" |
| Kalender: drag task untuk ganti tanggal, view timeline | Fase 2 | Asana Timeline | Lanjutan kalender MVP |
| Import mode gabung, halaman Sampah (pulihkan data terhapus) | Fase 2 | — | Lanjutan export/import MVP |
| Laporan mingguan/bulanan per klien + export | Fase 2 | — | Evaluasi dan penagihan |
| Notes per project (MOM, catatan teknis) | Fase 2 | Notion | Pengganti catatan di list.txt |
| PWA + notifikasi due date | Fase 2 | — | Akses dari HP |
| Recurring task, template task (contoh: "Deploy checklist") | Fase 3 | Asana | Mengurangi pekerjaan berulang |
| Integrasi GitLab/GitHub (link commit/MR ke task) | Fase 3 | Linear | Jejak kerja otomatis |
| AI: ringkas laporan, ubah catatan bebas jadi task | Fase 3 | — | Mempercepat input |
| Share read-only laporan ke klien | Fase 3 | — | Transparansi ke klien |

## Alur status & tampilan utama

Setiap task punya satu status yang berubah seiring waktu; perubahan itu dicatat di activity log dan menjadi bahan laporan harian.

```mermaid
stateDiagram-v2
    direction LR
    [*] --> Todo
    Todo --> OnProgress
    OnProgress --> Done : masuk laporan Done hari itu
    OnProgress --> Blocked : terhambat
    Blocked --> OnProgress : lanjut
    Todo --> Dropped : dibatalkan
    Blocked --> Dropped
    Done --> [*]
    Dropped --> [*]
    OnProgress : On Progress
    note right of Blocked : Todo + Blocked = Pending
```

Pending di list.txt dipecah dua: Todo (belum mulai) dan Blocked (menunggu sesuatu), sehingga alasan tertundanya terlihat. Tugas yang masih berjalan (Todo, On Progress, Blocked) boleh pindah ke status mana pun, termasuk Dropped dan langsung Done. Tugas yang sudah ditutup (Done, Dropped) harus dibuka lagi ke Todo atau On Progress dulu sebelum bisa Blocked/Dropped/Done lagi; tombol Urungkan tetap bisa mengembalikan status sebelumnya. Status Backlog sengaja tidak dipakai: lima status sudah cukup dan lebih mudah dipahami orang awam; task "nanti saja" cukup berstatus Todo tanpa due date.

**Tampilan utama (MVP)**

1. **Today**: task On Progress, Pending, dan jatuh tempo hari ini, dikelompokkan per project; quick add di atas.
2. **Project**: header (klien, URL stage/prod, repo) + tab List dan Board.
3. **Board**: kolom per status, kartu bisa di-drag; filter per klien/label/prioritas.
4. **Task detail** (panel samping): deskripsi markdown, checklist, label, prioritas, due date, riwayat aktivitas.
5. **Kalender**: tampilan bulan/minggu, task tampil di due date dengan warna klien; klik tanggal untuk tambah task.
6. **Laporan harian**: pilih tanggal → pratinjau format Done / On Progress / Pending → tombol Copy.
7. **Master data Client**: tabel klien dengan pencarian dan filter aktif/nonaktif, tambah/ubah di panel samping; detail klien berisi daftar project dan tab Riwayat.
8. **Settings**: anggota & role (undang, ubah Admin/Member), label, import list.txt. Project, alias, dan anggota project diatur di halaman Project (panel samping + tab Anggota).

## Prinsip desain (mudah untuk pengguna awam)

Tampilan harus bisa dipakai tanpa penjelasan: satu halaman, satu tujuan, satu tombol utama.

- **Bahasa sehari-hari**: "Hari Ini", "Tambah tugas", "Selesai", bukan istilah teknis. Status tampil sebagai Belum mulai, Dikerjakan, Tertahan, Selesai, Dibatalkan.
- **Satu tombol utama per layar**: tombol "+ Tambah tugas" selalu terlihat di posisi yang sama.
- **Sedikit pilihan di awal**: form tambah task cukup judul + project; prioritas, label, due date muncul sebagai pilihan opsional.
- **Warna punya arti**: merah = terlambat/P0, kuning = tertahan, hijau = selesai; selalu disertai teks atau ikon, bukan warna saja.
- **Aman salah klik**: setiap hapus/pindah status ada toast "Urungkan" selama 5 detik; tidak ada dialog konfirmasi berlapis.
- **Empty state yang membimbing**: halaman kosong berisi penjelasan singkat + tombol aksi ("Belum ada project. Buat project pertama").
- **Onboarding 3 langkah**: nama workspace → client pertama → project & tugas pertama (langkah 2 dan 3 bisa dilewati), lalu masuk ke Hari Ini; opsi impor list.txt menyusul (T-21).
- **Pengguna mahir tetap cepat**: shortcut keyboard dan sintaks quick add (`!p1 #bug`) tersedia, tetapi tidak wajib diketahui.
- **Konsisten dan lapang**: font 14–16 px, jarak lega, maksimal 3 warna aksen, mode terang dan gelap.

## Kebutuhan non-fungsional

- **Cepat**: halaman Hari Ini dan Board tampil < 1 detik untuk ~2.000 task; update status optimistic (tanpa menunggu server).
- **Keyboard**: shortcut untuk tambah task (N), pencarian (Ctrl+K), pindah status (1–5).
- **Responsif + PWA**: bisa dipakai di HP untuk cek dan centang task.
- **Aksesibel**: kontras warna memenuhi WCAG AA, semua aksi bisa dengan keyboard.
- **Keamanan**: login wajib, HTTPS, tidak menyimpan password klien; validasi input di server dengan Zod.
- **Data aman**: export semua data ke JSON/Markdown kapan saja; backup harian `pg_dump` lewat GitHub Actions terjadwal (sekaligus keep-alive agar Supabase tidak pause).
- **Hemat kuota gratis**: query dengan index pada workspace_id, status, due_date; hindari polling, pakai revalidasi setelah mutasi.
- **Bahasa**: UI Bahasa Indonesia, isi task bebas campur Inggris.

## Tech stack & arsitektur

Stack sudah diputuskan: Next.js di Vercel + Supabase PostgreSQL + Better Auth, disusun dengan Clean Architecture di sisi logika dan Atomic Design di sisi UI. Semua layanan memakai paket gratis, tanpa server sendiri.

**Tech stack**

| Lapisan | Pilihan | Catatan |
| --- | --- | --- |
| Framework | Next.js (App Router) + TypeScript | Server Actions untuk mutasi, Route Handler untuk import/export |
| Database | Supabase PostgreSQL, paket Free (dipakai sebagai database saja) | 500 MB, 2 project (dev + prod). Lihat [setup-database.md](../03-guides/setup-database.md) untuk koneksi, pause, dan backup |
| ORM & migrasi | Drizzle ORM (`drizzle-orm/postgres-js`) + drizzle-kit | Satu-satunya alat migrasi; adapter Better Auth `provider: "pg"` |
| Auth | Better Auth (email + password) + plugin organization untuk workspace, undangan, dan role | Tabel user/session di database yang sama; login Google bisa menyusul |
| Validasi | Zod | Dipakai di use case dan form |
| UI | Tailwind CSS + shadcn/ui (Radix) | Komponen dasar aksesibel, mudah disesuaikan |
| Form | React Hook Form + Zod | |
| Drag & drop | dnd-kit | Board kanban |
| Data fetching | Server Components + TanStack Query untuk interaksi client | Optimistic update saat pindah status |
| Testing | Vitest (domain & use case) + Playwright (e2e) | |
| Kalender | Komponen kalender sendiri dari atoms/molecules + date-fns | Ringan; FullCalendar sebagai alternatif bila butuh drag di Fase 2 |
| Deploy | Vercel paket Hobby (gratis) | Paket Hobby untuk pemakaian non-komersial; bila dipakai tim kantor secara komersial, pertimbangkan paket Pro |

**Clean Architecture**

Aturan utama: dependensi hanya mengarah ke dalam. Domain tidak tahu Next.js, Drizzle, atau Better Auth.

```mermaid
flowchart LR
    P[Presentation<br/>app/ + components] --> A[Application<br/>use cases]
    A --> D[Domain<br/>entities, rules]
    I[Infrastructure<br/>Drizzle, Better Auth] --> A
    I --> D
```

| Lapisan | Isi | Contoh |
| --- | --- | --- |
| Domain | Entity, value object, aturan bisnis, interface repository | `Task`, `TaskStatus`, `Priority`, `canTransition(from, to)`, `TaskRepository` |
| Application | Use case, DTO, port | `CreateTask`, `ChangeTaskStatus`, `GenerateDailyReport`, `ImportListTxt` |
| Infrastructure | Implementasi repository, DB, auth, parser | `DrizzleTaskRepository`, schema Drizzle, konfigurasi Better Auth, parser list.txt |
| Presentation | Route Next.js, Server Actions, komponen UI | `app/(app)/today/page.tsx`, `actions/task.ts` |

Usulan struktur folder:

```text
src/
├─ app/                      # Next.js routes (tipis: panggil use case lewat actions)
│  ├─ (auth)/login/
│  ├─ (app)/today/
│  ├─ (app)/projects/[id]/
│  ├─ (app)/reports/
│  └─ api/auth/[...all]/     # handler Better Auth
├─ domain/
│  ├─ entities/              # task.ts, project.ts, client.ts
│  ├─ value-objects/         # task-status.ts, priority.ts
│  └─ repositories/          # interface saja
├─ application/
│  └─ use-cases/             # create-task.ts, change-task-status.ts, generate-daily-report.ts
├─ infrastructure/
│  ├─ db/                    # drizzle schema, client, migrations
│  ├─ repositories/          # drizzle-task-repository.ts
│  ├─ auth/                  # better-auth config
│  └─ importers/             # list-txt-parser.ts
├─ presentation/
│  ├─ actions/               # server actions
│  └─ components/            # Atomic Design (lihat di bawah)
└─ lib/                      # util umum, container DI sederhana
```

**Atomic Design**

| Level | Isi | Contoh di TaskFlow |
| --- | --- | --- |
| Atoms | Elemen terkecil, tanpa logika bisnis | Button, Input, Checkbox, Badge, Avatar, Icon, Kbd |
| Molecules | Gabungan beberapa atom | StatusPill, PriorityBadge, QuickAddInput, SearchBox, DatePickerField |
| Organisms | Bagian layar yang utuh | TaskCard, TaskList, BoardColumn, TaskDetailPanel, Sidebar, DailyReportPreview |
| Templates | Kerangka layout tanpa data | AppShell (sidebar + header), BoardTemplate, ListTemplate |
| Pages | Template + data nyata | `app/(app)/today/page.tsx`, `app/(app)/projects/[id]/page.tsx` |

Aturan: atoms dan molecules tidak boleh memanggil Server Action atau use case; data masuk lewat props dari organisms/pages.

## Roadmap & pertanyaan terbuka

Urutan kerja: rapikan keputusan di bawah dulu, baru mulai coding MVP; tanggal tiap fase ditentukan setelah pertanyaan terbuka terjawab.

**Roadmap**

1. **Fase 0 – Desain**: finalisasi PRD ini, skema database, wireframe Today/Board/Laporan.
2. **Fase 1 – MVP (v0.1.0 → v1.0.0)**: dipecah menjadi 23 task di [daftar task](../04-tasks/README.md). Kriteria lulus: dipakai harian dan list.txt berhenti diperbarui.
3. **Fase 2 – Rapi**: Blocked + menunggu siapa, release checklist stage/prod, drag di kalender + timeline, role Viewer, laporan per klien, notes, PWA.
4. **Fase 3 – Otomasi**: recurring/template, integrasi GitLab/GitHub, AI ringkasan, share laporan ke klien.

**Pertanyaan terbuka untuk dibahas**

- [x] Dipakai tim? Ya, disiapkan sejak MVP lewat workspace + role Admin/Member (diputuskan 30-11-2026).
- [x] Member melihat semua project atau hanya yang ditugaskan? Bisa keduanya, diatur lewat permission role "Lihat semua project" (diputuskan 30-11-2026).
- [ ] Laporan harian dikirim ke mana (WhatsApp, Slack, email)? Formatnya persis seperti list.txt atau boleh berubah?
- [ ] Apakah "UP stage / UP prod" dianggap task sendiri, atau checklist di dalam task fitur?
- [ ] Credential (seperti akun staging di entri 01-10-2026) disimpan di mana? Usulan: tetap di password manager, TaskFlow hanya menyimpan link.
- [ ] Perlu time tracking sederhana (jam per task) untuk penagihan klien?
- [x] Stack: Next.js + Better Auth + Drizzle, Clean Architecture + Atomic Design (diputuskan 30-11-2026).
- [x] Deploy & database: Vercel Hobby + Supabase PostgreSQL Free, tanpa server sendiri (diputuskan 30-11-2026; Turso batal karena perlu daftar akun baru).
- [ ] Import list.txt: semua riwayat sejak Juli 2026, atau hanya task yang masih aktif?
- [ ] Nama final aplikasi: tetap "TaskFlow"?
