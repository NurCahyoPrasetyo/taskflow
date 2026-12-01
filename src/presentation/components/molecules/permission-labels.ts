import type { Permission } from "@/domain/value-objects/permission";

/** Nama dan penjelasan tiap permission di tabel role, dalam bahasa sehari-hari. */
export const PERMISSION_LABELS: Record<
  Permission,
  { label: string; description: string }
> = {
  "workspace.manage": {
    label: "Ubah pengaturan workspace",
    description: "Ganti nama workspace.",
  },
  "member.manage": {
    label: "Kelola anggota & role",
    description: "Undang anggota, ganti role, dan atur akses di halaman ini.",
  },
  "client.manage": {
    label: "Kelola data client",
    description: "Tambah, ubah, nonaktifkan, dan hapus client.",
  },
  "project.manage": {
    label: "Buat & kelola project",
    description: "Tambah, ubah, arsipkan project, dan atur anggotanya.",
  },
  "project.view_all": {
    label: "Lihat semua project",
    description:
      "Bila dimatikan, hanya melihat project tempat ia ditambahkan sebagai anggota.",
  },
  "task.create": {
    label: "Buat tugas",
    description: "Tambah tugas di project yang bisa ia lihat.",
  },
  "task.update": {
    label: "Ubah tugas",
    description: "Ubah isi dan status tugas.",
  },
  "task.delete_any": {
    label: "Hapus tugas milik orang lain",
    description: "Tugas buatan sendiri selalu bisa dihapus.",
  },
  "report.view_all": {
    label: "Lihat laporan semua anggota",
    description: "Bila dimatikan, hanya melihat laporan sendiri.",
  },
  "data.transfer": {
    label: "Import & export data",
    description: "Unduh cadangan data dan memulihkannya.",
  },
  "activity.view_all": {
    label: "Lihat aktivitas semua anggota",
    description: "Bila dimatikan, hanya melihat aktivitas sendiri.",
  },
};
