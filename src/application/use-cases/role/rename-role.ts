import { diffChanges } from "@/domain/entities/activity";
import { assertRenamable } from "@/domain/entities/role";
import { ConflictError, NotFoundError } from "@/domain/errors/domain-error";
import type { RoleRepository } from "@/domain/repositories/role-repository";
import type { RequestContext } from "../../context/request-context";
import { renameRoleSchema, type RenameRoleInput } from "../../dto/role";
import type { ActivityLogger } from "../../ports/activity-logger";
import type { TransactionRunner } from "../../ports/transaction-runner";

/** Ganti nama role custom. Nama role bawaan tetap. */
export class RenameRole {
  constructor(
    private readonly roles: RoleRepository,
    private readonly activity: ActivityLogger,
    private readonly tx: TransactionRunner,
  ) {}

  async execute(
    ctx: RequestContext,
    input: RenameRoleInput,
  ): Promise<{ name: string; changed: boolean }> {
    const { roleId, name } = renameRoleSchema.parse(input);
    ctx.require("member.manage");
    const { workspaceId } = ctx;

    return this.tx.run(async () => {
      const role = await this.roles.findById(workspaceId, roleId);
      if (!role) throw new NotFoundError("role", roleId);
      assertRenamable(role);
      if (role.name === name) return { name, changed: false };
      if (await this.roles.isNameTaken(workspaceId, name, role.id)) {
        throw new ConflictError("role", "name");
      }

      await this.roles.rename(workspaceId, role.id, name);
      await this.activity.log(ctx, {
        entityType: "role",
        entityId: role.id,
        action: "updated",
        entityLabel: name,
        changes: diffChanges({ name: role.name }, { name }),
      });
      return { name, changed: true };
    });
  }
}
