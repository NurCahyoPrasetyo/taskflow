import { diffChanges } from "@/domain/entities/activity";
import { assertMemberChange } from "@/domain/entities/member";
import { isOwnerRole } from "@/domain/entities/role";
import { NotFoundError } from "@/domain/errors/domain-error";
import type { MemberRepository } from "@/domain/repositories/member-repository";
import type { RequestContext } from "../../context/request-context";
import {
  setMemberStatusSchema,
  type SetMemberStatusInput,
} from "../../dto/member";
import type { ActivityLogger } from "../../ports/activity-logger";
import type { TransactionRunner } from "../../ports/transaction-runner";

/**
 * Nonaktifkan anggota (tidak bisa membuka workspace lagi, datanya tetap) atau aktifkan
 * lagi. Owner terakhir tidak bisa dinonaktifkan.
 */
export class SetMemberStatus {
  constructor(
    private readonly members: MemberRepository,
    private readonly activity: ActivityLogger,
    private readonly tx: TransactionRunner,
  ) {}

  async execute(
    ctx: RequestContext,
    input: SetMemberStatusInput,
  ): Promise<{ changed: boolean }> {
    const { memberId, status } = setMemberStatusSchema.parse(input);
    ctx.require("member.manage");
    const { workspaceId } = ctx;

    return this.tx.run(async () => {
      const member = await this.members.findById(workspaceId, memberId);
      if (!member) throw new NotFoundError("member", memberId);
      if (member.status === status) return { changed: false };

      assertMemberChange({
        actorIsOwner: ctx.isOwner,
        actorUserId: ctx.user.id,
        target: {
          userId: member.userId,
          isOwner: isOwnerRole({
            name: member.roleName,
            isSystem: member.roleIsSystem,
          }),
          status: member.status,
        },
        change: { kind: status === "active" ? "activate" : "deactivate" },
        activeOwners: await this.members.countActiveOwners(workspaceId),
      });

      await this.members.update(workspaceId, member.id, { status });
      await this.activity.log(ctx, {
        entityType: "member",
        entityId: member.id,
        action: status === "active" ? "activated" : "deactivated",
        entityLabel: member.name,
        changes: diffChanges({ status: member.status }, { status }),
      });
      return { changed: true };
    });
  }
}
