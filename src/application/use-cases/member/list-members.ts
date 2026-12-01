import { invitationState } from "@/domain/entities/invitation";
import {
  memberChangeBlocker,
  type MemberDetails,
} from "@/domain/entities/member";
import { isOwnerRole } from "@/domain/entities/role";
import type { InvitationRepository } from "@/domain/repositories/invitation-repository";
import type { MemberRepository } from "@/domain/repositories/member-repository";
import type { RoleRepository } from "@/domain/repositories/role-repository";
import type { RequestContext } from "../../context/request-context";
import type { MemberListDto } from "../../dto/member";
import { systemClock, type Clock } from "../../ports/clock";

const isOwnerMember = (member: MemberDetails) =>
  isOwnerRole({ name: member.roleName, isSystem: member.roleIsSystem });

/**
 * Halaman Pengaturan → Anggota. Semua anggota boleh melihat daftar anggota; undangan dan
 * kontrol ubah hanya untuk `member.manage` (dicek ulang di use case perubahan).
 */
export class ListMembers {
  constructor(
    private readonly members: MemberRepository,
    private readonly invitations: InvitationRepository,
    private readonly roles: RoleRepository,
    private readonly clock: Clock = systemClock,
  ) {}

  async execute(ctx: RequestContext): Promise<MemberListDto> {
    const { workspaceId } = ctx;
    const canManage = ctx.can("member.manage");
    // Berurutan, bukan Promise.all: query paralel di luar transaksi lewat transaction
    // pooler Supabase pernah membuat koneksi macet (pool habis, semua halaman menggantung).
    const members = await this.members.list(workspaceId);
    const invitations = canManage
      ? await this.invitations.listPending(workspaceId)
      : [];
    const roles = canManage ? await this.roles.list(workspaceId) : [];
    const activeOwners = members.filter(
      (m) => m.status === "active" && isOwnerMember(m),
    ).length;
    const now = this.clock.now();

    return {
      canManage,
      members: members.map((member) => {
        const rule = {
          actorIsOwner: ctx.isOwner,
          actorUserId: ctx.user.id,
          target: {
            userId: member.userId,
            isOwner: isOwnerMember(member),
            status: member.status,
          },
          activeOwners,
        };
        return {
          id: member.id,
          name: member.name,
          email: member.email,
          roleId: member.roleId,
          roleName: member.roleName,
          status: member.status,
          joinedAt: member.joinedAt,
          isSelf: member.userId === ctx.user.id,
          roleChangeBlocker: memberChangeBlocker({
            ...rule,
            change: { kind: "role", toOwner: false },
          }),
          statusChangeBlocker: memberChangeBlocker({
            ...rule,
            change: {
              kind: member.status === "active" ? "deactivate" : "activate",
            },
          }),
        };
      }),
      invitations: invitations.map((invitation) => ({
        id: invitation.id,
        email: invitation.email,
        roleName: invitation.roleName,
        inviterName: invitation.inviterName,
        expiresAt: invitation.expiresAt,
        expired: invitationState(invitation, now) === "expired",
      })),
      roleOptions: roles
        .filter((role) => ctx.isOwner || !isOwnerRole(role))
        .map((role) => ({
          id: role.id,
          name: role.name,
          isOwner: isOwnerRole(role),
        })),
    };
  }
}
