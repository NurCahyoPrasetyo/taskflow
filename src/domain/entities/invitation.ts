import {
  InvitationEmailMismatchError,
  InvitationUnavailableError,
} from "../errors/domain-error";
import type { InvitationStatus } from "../value-objects/invitation-status";

/** Link undangan berlaku 7 hari sejak dibuat. */
export const INVITATION_TTL_DAYS = 7;

const DAY_MS = 24 * 60 * 60 * 1000;

export type Invitation = {
  id: string;
  workspaceId: string;
  /** Selalu huruf kecil (`normalizeEmail`). */
  email: string;
  roleId: string;
  status: InvitationStatus;
  invitedBy: string;
  expiresAt: Date;
  createdAt: Date;
};

/** Undangan beserta nama yang ditampilkan di halaman terima undangan dan daftar undangan. */
export type InvitationDetails = Invitation & {
  workspaceName: string;
  roleName: string;
  roleIsSystem: boolean;
  inviterName: string;
};

/** Keadaan undangan saat dibuka: `pending` yang lewat waktunya dianggap kedaluwarsa. */
export type InvitationState = InvitationStatus;

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function invitationExpiresAt(now: Date): Date {
  return new Date(now.getTime() + INVITATION_TTL_DAYS * DAY_MS);
}

export function invitationState(
  invitation: Pick<Invitation, "status" | "expiresAt">,
  now: Date,
): InvitationState {
  if (invitation.status === "pending" && invitation.expiresAt <= now) {
    return "expired";
  }
  return invitation.status;
}

/**
 * Undangan hanya bisa diterima selagi tertunda dan belum kedaluwarsa, oleh akun yang
 * emailnya sama dengan email yang diundang (tanpa beda huruf besar/kecil).
 */
export function assertAcceptable(
  invitation: Pick<Invitation, "status" | "expiresAt" | "email">,
  userEmail: string,
  now: Date,
): void {
  const state = invitationState(invitation, now);
  if (state !== "pending") throw new InvitationUnavailableError(state);
  if (normalizeEmail(userEmail) !== normalizeEmail(invitation.email)) {
    throw new InvitationEmailMismatchError();
  }
}
