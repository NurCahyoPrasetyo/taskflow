import { diffChanges } from "@/domain/entities/activity";
import { assertAcceptable } from "@/domain/entities/invitation";
import {
  ConflictError,
  InvitationUnavailableError,
  NotFoundError,
} from "@/domain/errors/domain-error";
import type { InvitationRepository } from "@/domain/repositories/invitation-repository";
import type { MemberRepository } from "@/domain/repositories/member-repository";
import type { UserPreferenceRepository } from "@/domain/repositories/user-preference-repository";
import type { UserContext } from "../../context/request-context";
import {
  invitationTokenSchema,
  type InvitationTokenInput,
} from "../../dto/member";
import type { ActivityLogger } from "../../ports/activity-logger";
import { systemClock, type Clock } from "../../ports/clock";
import type { InvitationTokens } from "../../ports/invitation-tokens";
import type { TransactionRunner } from "../../ports/transaction-runner";

/**
 * User yang sedang login bergabung lewat link undangan dengan role dari undangan.
 * Belum ada permission karena user belum menjadi anggota; yang dicek adalah token, masa
 * berlaku, dan email akun. Anggota yang pernah dinonaktifkan diaktifkan lagi.
 */
export class AcceptInvitation {
  constructor(
    private readonly invitations: InvitationRepository,
    private readonly members: MemberRepository,
    private readonly preferences: UserPreferenceRepository,
    private readonly tokens: InvitationTokens,
    private readonly activity: ActivityLogger,
    private readonly tx: TransactionRunner,
    private readonly clock: Clock = systemClock,
  ) {}

  async execute(
    ctx: UserContext,
    input: InvitationTokenInput,
  ): Promise<{ workspaceId: string }> {
    const { token } = invitationTokenSchema.parse(input);
    const userId = ctx.user.id;

    return this.tx.run(async () => {
      const invitation = await this.invitations.findByTokenHash(
        this.tokens.hash(token),
      );
      if (!invitation) throw new NotFoundError("invitation", "token");
      assertAcceptable(invitation, ctx.user.email, this.clock.now());
      const { workspaceId } = invitation;

      // Workspace undangan diutamakan agar "sudah anggota" terdeteksi lebih dulu.
      const active = await this.members.findActiveMembership(
        userId,
        workspaceId,
      );
      if (active?.workspaceId === workspaceId) {
        throw new ConflictError("member", "user");
      }
      // MVP: satu akun satu workspace (belum ada pindah workspace).
      if (active) throw new ConflictError("member", "workspace");

      const closed = await this.invitations.closePending(
        workspaceId,
        invitation.id,
        "accepted",
      );
      if (!closed) throw new InvitationUnavailableError("accepted");

      const existing = await this.members.findByUserId(workspaceId, userId);
      let memberId: string;
      if (existing) {
        await this.members.update(workspaceId, existing.id, {
          roleId: invitation.roleId,
          status: "active",
        });
        memberId = existing.id;
      } else {
        const member = await this.members.create({
          workspaceId,
          userId,
          roleId: invitation.roleId,
        });
        memberId = member.id;
      }
      await this.preferences.saveDefaultWorkspaceId(userId, workspaceId);

      await this.activity.log(
        { workspaceId, user: ctx.user },
        {
          entityType: "member",
          entityId: memberId,
          action: "joined",
          entityLabel: ctx.user.name,
          changes: diffChanges(existing ? { status: existing.status } : {}, {
            email: invitation.email,
            role: invitation.roleName,
            status: "active",
          }),
        },
      );
      return { workspaceId };
    });
  }
}
