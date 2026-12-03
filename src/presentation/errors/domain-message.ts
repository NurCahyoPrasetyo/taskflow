import {
  ChecklistFullError,
  ClientInUseError,
  ForbiddenError,
  InvitationEmailMismatchError,
  InvitationUnavailableError,
  MemberRuleError,
  NotFoundError,
  ProtectedRoleError,
  QuickAddProjectRequiredError,
  RoleInUseError,
  TaskStatusTransitionError,
  UndoUnavailableError,
} from "@/domain/errors/domain-error";

const NOT_FOUND_MESSAGES: Record<string, string> = {
  client: "Client tidak ditemukan. Mungkin sudah dihapus.",
  project: "Project tidak ditemukan. Mungkin sudah dihapus.",
  workspace: "Workspace tidak ditemukan.",
  role: "Role tidak ditemukan. Mungkin sudah dihapus.",
  member: "Anggota tidak ditemukan.",
  invitation:
    "Undangan tidak ditemukan. Mungkin sudah dibatalkan atau sudah dipakai.",
  task: "Tugas tidak ditemukan. Mungkin sudah dihapus.",
  label: "Label tidak ditemukan. Mungkin sudah dihapus.",
  checklist: "Poin checklist tidak ditemukan. Mungkin sudah dihapus.",
};

const MEMBER_RULE_MESSAGES: Record<MemberRuleError["rule"], string> = {
  owner_only:
    "Hanya Owner yang bisa menjadikan, mengubah, atau menonaktifkan Owner.",
  last_owner:
    "Workspace butuh minimal satu Owner. Jadikan anggota lain Owner dulu.",
  self_deactivate:
    "Kamu tidak bisa menonaktifkan dirimu sendiri. Minta anggota lain melakukannya.",
};

const INVITATION_UNAVAILABLE_MESSAGES: Record<
  InvitationUnavailableError["reason"],
  string
> = {
  accepted: "Undangan ini sudah dipakai.",
  revoked: "Undangan ini sudah dibatalkan. Minta link baru ke admin workspace.",
  expired:
    "Undangan ini sudah kedaluwarsa. Minta link baru ke admin workspace.",
};

const PROTECTED_ROLE_MESSAGES: Record<ProtectedRoleError["action"], string> = {
  change_permissions:
    "Akses Owner tidak bisa diubah. Owner selalu bisa melakukan semuanya.",
  rename: "Nama role bawaan (Owner, Admin, Member) tidak bisa diganti.",
  delete: "Role bawaan (Owner, Admin, Member) tidak bisa dihapus.",
};

function roleInUseMessage({ members, pendingInvitations }: RoleInUseError) {
  const users = [
    members > 0 ? `${members} anggota` : null,
    pendingInvitations > 0
      ? `${pendingInvitations} undangan yang belum diterima`
      : null,
  ]
    .filter(Boolean)
    .join(" dan ");
  return `Role ini masih dipakai ${users}. Pindahkan mereka ke role lain dulu, lalu hapus lagi.`;
}

/**
 * Pesan bahasa awam untuk error domain yang umum, atau null bila error tidak dikenal
 * (biarkan dilempar agar tercatat). Error khusus form, misal kode dobel, ditangani di action.
 */
export function domainErrorMessage(error: unknown): string | null {
  if (error instanceof ForbiddenError) {
    return "Kamu tidak punya akses untuk melakukan ini. Minta Owner atau Admin workspace untuk memberi akses.";
  }
  if (error instanceof ProtectedRoleError) {
    return PROTECTED_ROLE_MESSAGES[error.action];
  }
  if (error instanceof RoleInUseError) return roleInUseMessage(error);
  if (error instanceof ClientInUseError) {
    return `Client ini masih punya ${error.activeProjects} project aktif. Arsipkan project-nya dulu, atau nonaktifkan client saja.`;
  }
  if (error instanceof MemberRuleError) return MEMBER_RULE_MESSAGES[error.rule];
  if (error instanceof InvitationUnavailableError) {
    return INVITATION_UNAVAILABLE_MESSAGES[error.reason];
  }
  if (error instanceof InvitationEmailMismatchError) {
    return "Undangan ini untuk email lain. Keluar dulu, lalu masuk atau daftar dengan email yang diundang.";
  }
  if (error instanceof TaskStatusTransitionError) {
    return "Tugas yang sudah Selesai atau Dibatalkan perlu dibuka lagi dulu (pilih Belum mulai atau Dikerjakan).";
  }
  if (error instanceof UndoUnavailableError) {
    return "Tidak bisa diurungkan karena statusnya sudah diubah lagi.";
  }
  if (error instanceof ChecklistFullError) {
    return `Checklist sudah berisi ${error.max} poin. Hapus yang sudah tidak perlu dulu.`;
  }
  if (error instanceof QuickAddProjectRequiredError) {
    return error.candidates > 1
      ? "Ada beberapa project untuk client itu. Pilih salah satu dulu."
      : "Pilih project untuk tugas ini dulu.";
  }
  if (error instanceof NotFoundError) {
    return NOT_FOUND_MESSAGES[error.entity] ?? "Data tidak ditemukan.";
  }
  return null;
}

/** Pesan untuk kunci tombol di daftar anggota (sama dengan pesan error-nya). */
export function memberRuleMessage(rule: MemberRuleError["rule"]): string {
  return MEMBER_RULE_MESSAGES[rule];
}

export function invitationUnavailableMessage(
  reason: InvitationUnavailableError["reason"],
): string {
  return INVITATION_UNAVAILABLE_MESSAGES[reason];
}
