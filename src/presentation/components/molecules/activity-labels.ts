import type {
  ActivityAction,
  ActivityEntityType,
} from "@/domain/entities/activity";

/** Nama jenis data dan aksi di filter Aktivitas, dalam bahasa sehari-hari. */
export const ACTIVITY_ENTITY_LABELS: Record<ActivityEntityType, string> = {
  workspace: "Workspace",
  client: "Client",
  project: "Project",
  task: "Tugas",
  user: "Akun (masuk/keluar)",
  role: "Role",
  member: "Anggota",
  invitation: "Undangan",
  label: "Label",
};

export const ACTIVITY_ACTION_LABELS: Record<ActivityAction, string> = {
  created: "Dibuat",
  updated: "Diubah",
  deleted: "Dihapus",
  restored: "Dipulihkan",
  status_changed: "Pindah status",
  logged_in: "Masuk",
  logged_out: "Keluar",
  revoked: "Dibatalkan",
  joined: "Bergabung",
  deactivated: "Dinonaktifkan",
  activated: "Diaktifkan lagi",
  archived: "Diarsipkan",
  member_added: "Anggota project ditambahkan",
  member_removed: "Anggota project dikeluarkan",
};
