import { MemberRuleError, type MemberRule } from "../errors/domain-error";
import type { MemberStatus } from "../value-objects/member-status";

export type Member = {
  id: string;
  workspaceId: string;
  userId: string;
  roleId: string;
  status: MemberStatus;
};

/** Keanggotaan aktif user di satu workspace beserta role-nya; dasar `RequestContext`. */
export type Membership = {
  memberId: string;
  workspaceId: string;
  workspaceName: string;
  roleId: string;
  roleName: string;
  roleIsSystem: boolean;
  /** Isi kolom `role.permissions` apa adanya; pakai `effectivePermissions` untuk memakainya. */
  rolePermissions: string[];
};

/** Anggota beserta nama, email, dan role-nya; dasar halaman Pengaturan → Anggota. */
export type MemberDetails = Member & {
  name: string;
  email: string;
  roleName: string;
  roleIsSystem: boolean;
  joinedAt: Date;
};

/** Perubahan pada anggota yang dijaga aturan Owner. */
export type MemberChange =
  | { kind: "role"; toOwner: boolean }
  | { kind: "deactivate" }
  | { kind: "activate" };

type MemberChangeInput = {
  /** Pelaku sendiri ber-role Owner bawaan. */
  actorIsOwner: boolean;
  actorUserId: string;
  target: { userId: string; isOwner: boolean; status: MemberStatus };
  change: MemberChange;
  /** Jumlah anggota aktif ber-role Owner di workspace, termasuk target. */
  activeOwners: number;
};

/**
 * Aturan yang menghalangi perubahan, atau null bila boleh. Dipakai use case (lewat
 * `assertMemberChange`) dan UI untuk mengunci tombol.
 * - Hanya Owner yang boleh menjadikan, mengubah, atau menonaktifkan Owner.
 * - Workspace selalu punya minimal satu Owner aktif.
 * - Anggota tidak bisa menonaktifkan dirinya sendiri.
 */
export function memberChangeBlocker({
  actorIsOwner,
  actorUserId,
  target,
  change,
  activeOwners,
}: MemberChangeInput): MemberRule | null {
  const touchesOwner =
    target.isOwner || (change.kind === "role" && change.toOwner);
  if (touchesOwner && !actorIsOwner) return "owner_only";

  const removesOwner =
    change.kind === "deactivate" || (change.kind === "role" && !change.toOwner);
  if (
    removesOwner &&
    target.isOwner &&
    target.status === "active" &&
    activeOwners <= 1
  ) {
    return "last_owner";
  }

  if (change.kind === "deactivate" && target.userId === actorUserId) {
    return "self_deactivate";
  }
  return null;
}

export function assertMemberChange(input: MemberChangeInput): void {
  const rule = memberChangeBlocker(input);
  if (rule) throw new MemberRuleError(rule);
}
