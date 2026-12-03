export class DomainError extends Error {
  constructor(
    message: string,
    readonly code: string = "domain_error",
  ) {
    super(message);
    this.name = new.target.name;
  }
}

export class NotFoundError extends DomainError {
  constructor(
    readonly entity: string,
    readonly id: string,
  ) {
    super(`${entity} ${id} not found`, "not_found");
  }
}

export class ForbiddenError extends DomainError {
  constructor(readonly permission: string) {
    super(`missing permission ${permission}`, "forbidden");
  }
}

/** Data bentrok dengan yang sudah ada, misal kode client dipakai dua kali. */
export class ConflictError extends DomainError {
  constructor(
    readonly entity: string,
    readonly field: string,
  ) {
    super(`${entity} ${field} already exists`, "conflict");
  }
}

/** Alias project sudah dipakai project lain di workspace (termasuk project yang dihapus). */
export class ProjectAliasTakenError extends ConflictError {
  constructor(readonly alias: string) {
    super("project", "alias");
  }
}

/** Aksi yang tidak berlaku untuk role bawaan. */
export type ProtectedRoleAction = "change_permissions" | "rename" | "delete";

/** Owner tidak bisa diubah; role bawaan tidak bisa diganti nama atau dihapus. */
export class ProtectedRoleError extends DomainError {
  constructor(readonly action: ProtectedRoleAction) {
    super(`system role cannot ${action}`, "role_protected");
  }
}

/** Role masih dipakai anggota atau undangan yang tertunda, jadi tidak bisa dihapus. */
export class RoleInUseError extends DomainError {
  constructor(
    readonly members: number,
    readonly pendingInvitations: number,
  ) {
    super(
      `role still used by ${members} members and ${pendingInvitations} invitations`,
      "role_in_use",
    );
  }
}

/** Client masih punya project aktif, jadi tidak bisa dihapus. */
export class ClientInUseError extends DomainError {
  constructor(readonly activeProjects: number) {
    super(
      `client still has ${activeProjects} active projects`,
      "client_in_use",
    );
  }
}

/** Pindah status yang tidak diizinkan, misal tugas Selesai langsung ke Tertahan. */
export class TaskStatusTransitionError extends DomainError {
  constructor(
    readonly from: string,
    readonly to: string,
  ) {
    super(`task status cannot change from ${from} to ${to}`, "task_status");
  }
}

/** Checklist satu tugas sudah mencapai batas jumlah poin. */
export class ChecklistFullError extends DomainError {
  constructor(readonly max: number) {
    super(`checklist already has ${max} items`, "checklist_full");
  }
}

/**
 * Quick add tanpa project: teks tidak diawali nama project yang dikenali (atau kode client
 * dengan beberapa project) dan pengguna belum memilih.
 */
export class QuickAddProjectRequiredError extends DomainError {
  constructor(readonly candidates: number) {
    super(
      `quick add needs a project (${candidates} candidates)`,
      "quick_add_project",
    );
  }
}

/** Urungkan tidak bisa lagi karena datanya sudah diubah setelah itu. */
export class UndoUnavailableError extends DomainError {
  constructor() {
    super("nothing to undo or data changed since", "undo_unavailable");
  }
}

/**
 * Aturan anggota yang dilanggar: hanya Owner yang boleh mengatur Owner, Owner terakhir
 * tidak boleh hilang, dan anggota tidak bisa menonaktifkan dirinya sendiri.
 */
export type MemberRule = "owner_only" | "last_owner" | "self_deactivate";

export class MemberRuleError extends DomainError {
  constructor(readonly rule: MemberRule) {
    super(`member rule violated: ${rule}`, "member_rule");
  }
}

/** Undangan yang sudah dipakai, dibatalkan, atau kedaluwarsa. */
export type InvitationUnavailableReason = "accepted" | "revoked" | "expired";

export class InvitationUnavailableError extends DomainError {
  constructor(readonly reason: InvitationUnavailableReason) {
    super(`invitation is ${reason}`, "invitation_unavailable");
  }
}

/** Undangan dibuka dengan akun yang emailnya berbeda dari email yang diundang. */
export class InvitationEmailMismatchError extends DomainError {
  constructor() {
    super("invitation email does not match", "invitation_email_mismatch");
  }
}

export const AUTHENTICATION_FAILURES = [
  "invalid_credentials",
  "email_taken",
  "weak_password",
  "too_many_attempts",
  "unknown",
] as const;

export type AuthenticationFailure = (typeof AUTHENTICATION_FAILURES)[number];

/** Gagal daftar/masuk. Pesan untuk pengguna dibuat di presentation dari `reason`. */
export class AuthenticationError extends DomainError {
  constructor(readonly reason: AuthenticationFailure) {
    super(`authentication failed: ${reason}`, "authentication_failed");
  }
}
