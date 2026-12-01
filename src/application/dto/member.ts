import { z } from "zod";
import type { InvitationState } from "@/domain/entities/invitation";
import type { MemberRule } from "@/domain/errors/domain-error";
import type { MemberStatus } from "@/domain/value-objects/member-status";

const memberId = z.uuid("Anggota tidak ditemukan.");
const roleId = z.uuid("Pilih role.");

export const inviteMemberSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, "Email wajib diisi.")
    .pipe(z.email("Format email belum benar.")),
  roleId,
});

export const revokeInvitationSchema = z.object({
  invitationId: z.uuid("Undangan tidak ditemukan."),
});

// Token dari URL: base64url, cukup dibatasi panjang dan karakternya.
export const invitationTokenSchema = z.object({
  token: z.string().regex(/^[A-Za-z0-9_-]{16,128}$/, "Link undangan rusak."),
});

export const changeMemberRoleSchema = z.object({ memberId, roleId });

export const setMemberStatusSchema = z.object({
  memberId,
  status: z.enum(["active", "inactive"]),
});

export type InviteMemberInput = z.input<typeof inviteMemberSchema>;
export type RevokeInvitationInput = z.input<typeof revokeInvitationSchema>;
export type InvitationTokenInput = z.input<typeof invitationTokenSchema>;
export type ChangeMemberRoleInput = z.input<typeof changeMemberRoleSchema>;
export type SetMemberStatusInput = z.input<typeof setMemberStatusSchema>;

/** Hasil undang: token asli hanya dikembalikan sekali untuk dijadikan link. */
export type CreatedInvitationDto = {
  id: string;
  email: string;
  roleName: string;
  token: string;
  expiresAt: Date;
};

export type MemberDto = {
  id: string;
  name: string;
  email: string;
  roleId: string;
  roleName: string;
  status: MemberStatus;
  joinedAt: Date;
  isSelf: boolean;
  /** Alasan ubah role / nonaktifkan dikunci untuk user ini, atau null bila boleh. */
  roleChangeBlocker: MemberRule | null;
  statusChangeBlocker: MemberRule | null;
};

export type PendingInvitationDto = {
  id: string;
  email: string;
  roleName: string;
  inviterName: string;
  expiresAt: Date;
  expired: boolean;
};

export type RoleOptionDto = { id: string; name: string; isOwner: boolean };

export type MemberListDto = {
  members: MemberDto[];
  /** Kosong bila user tidak punya `member.manage`. */
  invitations: PendingInvitationDto[];
  /** Role yang boleh dipilih user ini (Owner hanya untuk Owner). */
  roleOptions: RoleOptionDto[];
  canManage: boolean;
};

/** Isi halaman `/invite/[token]` untuk siapa pun yang memegang link. */
export type InvitationPreviewDto = {
  workspaceName: string;
  roleName: string;
  email: string;
  inviterName: string;
  state: InvitationState;
  expiresAt: Date;
};
