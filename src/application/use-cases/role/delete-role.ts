import { diffChanges } from "@/domain/entities/activity";
import { assertDeletable } from "@/domain/entities/role";
import { NotFoundError } from "@/domain/errors/domain-error";
import type { RoleRepository } from "@/domain/repositories/role-repository";
import type { RequestContext } from "../../context/request-context";
import { deleteRoleSchema, type DeleteRoleInput } from "../../dto/role";
import type { ActivityLogger } from "../../ports/activity-logger";
import type { TransactionRunner } from "../../ports/transaction-runner";

/** Hapus permanen role custom yang tidak dipakai anggota maupun undangan tertunda. */
export class DeleteRole {
  constructor(
    private readonly roles: RoleRepository,
    private readonly activity: ActivityLogger,
    private readonly tx: TransactionRunner,
  ) {}

  async execute(ctx: RequestContext, input: DeleteRoleInput): Promise<void> {
    const { roleId } = deleteRoleSchema.parse(input);
    ctx.require("member.manage");
    const { workspaceId } = ctx;

    await this.tx.run(async () => {
      const role = await this.roles.findById(workspaceId, roleId);
      if (!role) throw new NotFoundError("role", roleId);
      assertDeletable(role, await this.roles.usage(workspaceId, role.id));

      await this.roles.delete(workspaceId, role.id);
      await this.activity.log(ctx, {
        entityType: "role",
        entityId: role.id,
        action: "deleted",
        entityLabel: role.name,
        changes: diffChanges(
          { name: role.name, permissions: role.permissions },
          {},
        ),
      });
    });
  }
}
