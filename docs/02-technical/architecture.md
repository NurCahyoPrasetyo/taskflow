# Arsitektur TaskFlow

Per 30-11-2026. Clean Architecture untuk logika, Atomic Design untuk UI. Ringkasan stack ada di [prd.md](../01-product/prd.md#tech-stack--arsitektur); dokumen ini menjelaskan aturan yang dipakai saat menulis kode.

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
│  ├─ (auth)/login, register, invite/[token]
│  ├─ (app)/today, projects/[slug], board, calendar, reports,
│  │       clients, activity, whats-new, settings/(members|roles|labels|data)
│  └─ api/auth/[...all]/route.ts # Better Auth handler
│  └─ api/export/route.ts        # streaming export
├─ domain/
│  ├─ entities/                  # task.ts, project.ts, client.ts, member.ts, role.ts
│  ├─ value-objects/             # task-status.ts, priority.ts, permission.ts
│  ├─ errors/                    # DomainError, NotFoundError, ForbiddenError
│  └─ repositories/              # interface: TaskRepository, UserPreferenceRepository, ...
├─ application/
│  ├─ context/                   # RequestContext (user + sesi; workspace & permission menyusul)
│  ├─ ports/                     # AuthService, ActivityLogger, Clock, IdGenerator, TransactionRunner
│  ├─ use-cases/<modul>/         # create-task.ts, whats-new/mark-whats-new-seen.ts, ...
│  └─ dto/                       # skema Zod input/output
├─ infrastructure/
│  ├─ db/                        # schema.ts, client.ts, drizzle-transaction-runner.ts, seed.ts, migrations/
│  ├─ repositories/              # drizzle-*.ts (drizzle-user-preference-repository.ts, ...)
│  ├─ activity/                  # drizzle-activity-logger.ts
│  ├─ auth/                      # better-auth.ts, better-auth-service.ts, auth-error.ts, session-cookie.ts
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
   ├─ request-context.ts         # getRequestContext() untuk halaman (app) dan server action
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
- Validasi sesi sebenarnya: `getRequestContext()` di `lib/request-context.ts` (di-`cache` per request). Layout `(app)` memanggilnya di dalam `<Suspense>` dan **setiap server action wajib memanggilnya sendiri**; tanpa sesi valid → redirect `/login`.
- Karena `cacheComponents` aktif, komponen yang membaca sesi harus berada di dalam `<Suspense>` miliknya sendiri di halaman (layout `(app)` tidak ikut dirender ulang saat navigasi antar-halaman di dalamnya).
- Daftar/masuk/keluar lewat server action (`presentation/actions/auth.ts`) yang memanggil `AuthService`; cookie sesi ditulis plugin `nextCookies`. Error Better Auth dipetakan ke `AuthenticationError(reason)` di infrastructure, lalu ke pesan ramah di `presentation/errors/auth-message.ts`.
- Parameter `next` setelah login hanya menerima path internal (`safeRedirectPath`) agar tidak bisa dipakai untuk open redirect.
- Pencatatan login/logout ke log aktivitas menyusul di T-07 (butuh workspace dari T-06).

## Log aktivitas

- Port `ActivityLogger` di application, implementasi Drizzle di infrastructure.
- Wajib dipanggil di setiap use case yang mengubah data. Review PR/task menolak use case mutasi tanpa log.
- `changes` hanya berisi field yang berubah. Field sensitif (password, token, `token_hash`) tidak pernah dimasukkan.
- `summary` dibuat dari template per aksi agar halaman Aktivitas tidak perlu merakit kalimat.
- Login/logout dicatat lewat hook Better Auth.
- Pengecualian: penanda pribadi milik user sendiri yang bukan data kerja, yaitu status baca What's New (`user_preference.last_seen_version`), tidak dicatat dan tidak butuh permission. Use case-nya tetap lewat `TransactionRunner`.

## Permission

- Kode permission didefinisikan di `domain/value-objects/permission.ts` (contoh `client.manage`, `project.view_all`, `task.delete_any`, `data.transfer`, `activity.view_all`).
- `RequestContext.require(code)` dipakai di use case; UI hanya menyembunyikan tombol sebagai kenyamanan.
- Query daftar project/task menerapkan filter `project_member` bila user tidak punya `project.view_all`.

## Export & import

- Format file: `{ meta: { format_version, app_version, exported_at, workspace }, data: { clients: [], projects: [], ... } }`.
- Export memakai Route Handler dengan `ReadableStream` agar tidak terkena batas body Vercel (sekitar 4,5 MB).
- Import: file dibaca di browser, divalidasi dengan skema Zod yang sama, lalu dikirim bertahap per jenis data dan per batch (misal 500 baris) ke server action. Urutan: role → member → client → project → label → task → checklist → task_label → activity_log.
- `format_version` dinaikkan bila struktur file berubah; importer wajib bisa membaca versi sebelumnya.

## UI: Atomic Design & app shell

| Tingkat | Isi saat ini | Aturan |
| --- | --- | --- |
| Atoms | shadcn/ui (`Button`, `Input`, `Textarea`, `Checkbox`, `Badge`, `Avatar`, `Kbd`, `Spinner`, `DropdownMenu`, `AlertDialog`, `Sheet`, `Toaster`, ...) + `Icon` | Tanpa logika bisnis |
| Molecules | `FormField`, `StatusPill`, `PriorityBadge`, `SearchBox`, `EmptyState`, `ConfirmDialog`, `WhatsNewEntryCard` | Data lewat props, tidak memanggil server action |
| Organisms | `Sidebar`, `Header`, `UserMenu`, `MarkWhatsNewSeen`, form auth | Boleh memanggil server action |
| Templates | `AppShell`, `PageLayout`, `ComingSoonPage` | Kerangka tanpa data; isi lewat props/slot |

- Layout `(app)` membungkus semua halaman dengan `AppShell`: sidebar (desktop) atau laci `Sheet` (HP, < 768 px), bar atas berisi `UserMenu`, dan footer versi dari `package.json`. Data user untuk header diambil di layout dalam `<Suspense>` sendiri.
- `Sidebar` membaca menu aktif dengan `usePathname` di dalam `<Suspense>` (fallback tanpa menu aktif), karena dengan `cacheComponents` hook itu bisa menunda render di route berparameter dinamis.
- Label status dan prioritas untuk UI ada di `STATUS_STYLES` (`status-pill.tsx`) dan `PRIORITY_STYLES` (`priority-badge.tsx`); nilai validnya tetap dari domain.
- Tema: `next-themes` menaruh kelas `dark` di `<html>` (`suppressHydrationWarning` di root layout). Pilihan saat ini disimpan di browser (localStorage); sinkron ke `user_preference.theme` belum dibuat karena butuh use case + log aktivitas (T-07).
- Warna: token di `src/app/globals.css` (`:root` dan `.dark`), termasuk `success`/`warning`/`danger` untuk status (hijau = selesai, kuning = tertahan, merah = mendesak; selalu disertai teks/ikon). `tests/design/contrast.test.ts` memastikan pasangan teks/latar ≥ 4.5:1 dan cincin fokus ≥ 3:1 di kedua tema; token baru yang dipakai untuk teks wajib ditambahkan ke test itu.

## What's New

- Isi di `src/content/whats-new.ts` (entri terbaru di atas); `latestWhatsNewVersion` = versi entri teratas. Patch tanpa entri tidak memunculkan badge.
- Perbandingan versi di `domain/value-objects/app-version.ts` (`compareVersions`, `hasUnseenVersion`; `last_seen_version` kosong atau rusak dianggap belum membaca).
- Layout `(app)` membaca `GetWhatsNewStatus` di dalam `<Suspense>` sendiri (di-`cache` per request karena sidebar dirender dua kali) lalu mengirim `hasUnseenWhatsNew` ke `Sidebar`, yang menampilkan titik merah di menu What's New.
- Halaman `/whats-new` memasang `MarkWhatsNewSeen` (client) yang memanggil server action `markWhatsNewSeenAction` di `useEffect`, bukan saat render server, agar prefetch tautan tidak ikut menandai. Action memanggil `refresh()` (`next/cache`) bila nilai berubah, karena layout tidak dirender ulang saat navigasi.

## Error & UX

- Error domain dipetakan ke pesan bahasa awam di presentation ("Kamu tidak punya akses untuk menghapus task ini").
- Mutasi di client memakai optimistic update + toast dengan tombol **Urungkan** (memanggil use case kebalikan, mis. restore). Pakai `useUndoToast()` dari `presentation/hooks` (durasi 5 detik).
- Dialog konfirmasi (`ConfirmDialog`) hanya untuk aksi yang tidak bisa diurungkan, misal hapus permanen.

## Testing

| Jenis | Alat | Cakupan wajib |
| --- | --- | --- |
| Unit | Vitest | Domain (transisi status, permission, parser quick add, parser list.txt) dan use case dengan repository palsu |
| Integrasi | Vitest + database dev/lokal | Repository Drizzle, exporter/importer bolak-balik (export → import → data sama) |
| E2E | Playwright | Alur utama per fitur: login, buat task, pindah status, laporan, export/import |

Lokasi file test:

- Unit test ditaruh di samping file yang diuji: `task.ts` → `task.test.ts` (`.test.tsx` untuk komponen, memakai Testing Library + jsdom).
- Test lintas lapisan di `tests/` (misal `tests/architecture`); E2E di `tests/e2e/*.spec.ts`.
- Test integrasi di `tests/integration` memakai `DATABASE_URL` dari `.env.local` dan berjalan di dalam transaksi yang selalu dibatalkan, sehingga tidak meninggalkan data. Tanpa `DATABASE_URL` test ini dilewati.
- Komponen shadcn/ui dipasang dengan `npx shadcn add <nama>` dan masuk ke `presentation/components/atoms` (alias di `components.json`).
