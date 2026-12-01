import { diffChanges } from "@/domain/entities/activity";
import { invitationExpiresAt } from "@/domain/entities/invitation";
import { isOwnerRole } from "@/domain/entities/role";
import {
  ConflictError,
  MemberRuleError,
  NotFoundError,
} from "@/domain/errors/domain-error";
import type { InvitationRepository } from "@/domain/repositories/invitation-repository";
import type { MemberRepository } from "@/domain/repositories/member-repository";
import type { RoleRepository } from "@/domain/repositories/role-repository";
import type { RequestContext } from "../../context/request-context";
import {
  inviteMemberSchema,
  type CreatedInvitationDto,
  type InviteMemberInput,
} from "../../dto/member";
import type { ActivityLogger } from "../../ports/activity-logger";
import { systemClock, type Clock } from "../../ports/clock";
import type { InvitationTokens } from "../../ports/invitation-tokens";
import type { TransactionRunner } from "../../ports/transaction-runner";

/**
 * Undang lewat email + role. Menghasilkan token untuk link yang disalin admin (belum ada
 * pengiriman email). Link lama untuk email yang sama dibatalkan, jadi satu email hanya
 * punya satu link yang berlaku.
 */
export class InviteMember {
  constructor(
    private readonly members: MemberRepository,
    private readonly invitations: InvitationRepository,
    private readonly roles: RoleRepository,
    private readonly tokens: InvitationTokens,
    private readonly activity: ActivityLogger,
    private readonly tx: TransactionRunner,
    private readonly clock: Clock = systemClock,
  ) {}

  async execute(
    ctx: RequestContext,
    input: InviteMemberInput,
  ): Promise<CreatedInvitationDto> {
    const { email, roleId } = inviteMemberSchema.parse(input);
    ctx.require("member.manage");
    const { workspaceId } = ctx;

    return this.tx.run(async () => {
      const role = await this.roles.findById(workspaceId, roleId);
      if (!role) throw new NotFoundError("role", roleId);
      if (isOwnerRole(role) && !ctx.isOwner) {
        throw new MemberRuleError("owner_only");
      }

      const existing = await this.members.findByEmail(workspaceId, email);
      if (existing?.status === "active") {
        throw new ConflictError("member", "email");
      }

      const older = await this.invitations.findPendingByEmail(
        workspaceId,
        email,
      );
      for (const old of older) {
        const closed = await this.invitations.closePending(
          workspaceId,
          old.id,
          "revoked",
        );
        if (!closed) continue;
        await this.activity.log(ctx, {
          entityType: "invitation",
          entityId: old.id,
          action: "revoked",
          entityLabel: old.email,
          changes: diffChanges({ status: "pending" }, { status: "revoked" }),
        });
      }

      const { token, tokenHash } = this.tokens.generate();
      const invitation = await this.invitations.create({
        workspaceId,
        email,
        roleId: role.id,
        invitedBy: ctx.user.id,
        expiresAt: invitationExpiresAt(this.clock.now()),
        tokenHash,
      });
      await this.activity.log(ctx, {
        entityType: "invitation",
        entityId: invitation.id,
        action: "created",
        entityLabel: email,
        changes: diffChanges(
          {},
          { email, role: role.name, expiresAt: invitation.expiresAt },
        ),
      });

      return {
        id: invitation.id,
        email,
        roleName: role.name,
        token,
        expiresAt: invitation.expiresAt,
      };
    });
  }
}
