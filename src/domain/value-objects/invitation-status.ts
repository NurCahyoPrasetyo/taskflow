export const INVITATION_STATUSES = [
  "pending",
  "accepted",
  "revoked",
  "expired",
] as const;

export type InvitationStatus = (typeof INVITATION_STATUSES)[number];
