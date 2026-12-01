import { diffChanges } from "@/domain/entities/activity";
import { assertMemberChange } from "@/domain/entities/member";
import { isOwnerRole } from "@/domain/entities/role";
import { NotFoundError } from "@/domain/errors/domain-error";
import type { MemberRepository } from "@/domain/repositories/member-repository";
import type { RoleRepository } from "@/domain/repositories/role-repository";
import type { RequestContext } from "../../context/request-context";
import {
  changeMemberRoleSchema,
  type ChangeMemberRoleInput,
} from "../../dto/member";
import type { ActivityLogger } from "../../ports/activity-logger";
import type { TransactionRunner } from "../../ports/transaction-runner";

/** Pindahkan anggota ke role lain; berlaku di request berikutnya tanpa keluar-masuk. */
export class ChangeMemberRole {
  constructor(
    private readonly members: MemberRepository,
    private readonly roles: RoleRepository,
    private readonly activity: ActivityLogger,
    private readonly tx: TransactionRunner,
  ) {}

  async execute(
    ctx: RequestContext,
    input: ChangeMemberRoleInput,
  ): Promise<{ changed: boolean }> {
    const { memberId, roleId } = changeMemberRoleSchema.parse(input);
    ctx.require("member.manage");
    const { workspaceId } = ctx;

    return this.tx.run(async () => {
      const member = await this.members.findById(workspaceId, memberId);
      if (!member) throw new NotFoundError("member", memberId);
      const role = await this.roles.findById(workspaceId, roleId);
      if (!role) throw new NotFoundError("role", roleId);
      if (member.roleId === role.id) return { changed: false };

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
        change: { kind: "role", toOwner: isOwnerRole(role) },
        activeOwners: await this.members.countActiveOwners(workspaceId),
      });

      await this.members.update(workspaceId, member.id, { roleId: role.id });
      await this.activity.log(ctx, {
        entityType: "member",
        entityId: member.id,
        action: "updated",
        entityLabel: member.name,
        changes: diffChanges({ role: member.roleName }, { role: role.name }),
      });
      return { changed: true };
    });
  }
}
