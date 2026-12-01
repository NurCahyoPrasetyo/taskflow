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
