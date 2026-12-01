import {
  ForbiddenError,
  NotFoundError,
  ProtectedRoleError,
  RoleInUseError,
} from "@/domain/errors/domain-error";

const NOT_FOUND_MESSAGES: Record<string, string> = {
  client: "Client tidak ditemukan. Mungkin sudah dihapus.",
  project: "Project tidak ditemukan. Mungkin sudah dihapus.",
  workspace: "Workspace tidak ditemukan.",
  role: "Role tidak ditemukan. Mungkin sudah dihapus.",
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
  if (error instanceof NotFoundError) {
    return NOT_FOUND_MESSAGES[error.entity] ?? "Data tidak ditemukan.";
  }
  return null;
}
