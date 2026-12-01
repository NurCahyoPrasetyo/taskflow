import type { Invitation, InvitationDetails } from "../entities/invitation";

export type NewInvitation = Pick<
  Invitation,
  "workspaceId" | "email" | "roleId" | "invitedBy" | "expiresAt"
> & { tokenHash: string };

/** Token asli tidak pernah disimpan; undangan dicari lewat hash-nya. */
export interface InvitationRepository {
  create(input: NewInvitation): Promise<Invitation>;
  findByTokenHash(tokenHash: string): Promise<InvitationDetails | null>;
  findById(workspaceId: string, id: string): Promise<InvitationDetails | null>;
  /** Undangan berstatus `pending` (termasuk yang sudah lewat waktunya), terbaru di atas. */
  listPending(workspaceId: string): Promise<InvitationDetails[]>;
  findPendingByEmail(workspaceId: string, email: string): Promise<Invitation[]>;
  /**
   * Ubah `pending` → `accepted` | `revoked`. False bila undangan sudah tidak tertunda
   * (keduluan aksi lain), sehingga satu link tidak bisa dipakai dua kali.
   */
  closePending(
    workspaceId: string,
    id: string,
    status: "accepted" | "revoked",
  ): Promise<boolean>;
}
