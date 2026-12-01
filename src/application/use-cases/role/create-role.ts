import { diffChanges } from "@/domain/entities/activity";
import { ConflictError } from "@/domain/errors/domain-error";
import type { RoleRepository } from "@/domain/repositories/role-repository";
import type { RequestContext } from "../../context/request-context";
import { createRoleSchema, type CreateRoleInput } from "../../dto/role";
import type { ActivityLogger } from "../../ports/activity-logger";
import type { TransactionRunner } from "../../ports/transaction-runner";

/** Role custom baru, mulai tanpa permission; aksesnya dicentang di tabel role. */
export class CreateRole {
  constructor(
    private readonly roles: RoleRepository,
    private readonly activity: ActivityLogger,
    private readonly tx: TransactionRunner,
  ) {}

  async execute(
    ctx: RequestContext,
    input: CreateRoleInput,
  ): Promise<{ id: string; name: string }> {
    const { name } = createRoleSchema.parse(input);
    ctx.require("member.manage");
    const { workspaceId } = ctx;

    return this.tx.run(async () => {
      if (await this.roles.isNameTaken(workspaceId, name)) {
        throw new ConflictError("role", "name");
      }
      // Null bila keduluan role lain dengan nama sama (index unik).
      const role = await this.roles.create(workspaceId, {
        name,
        permissions: [],
        isSystem: false,
      });
      if (!role) throw new ConflictError("role", "name");

      await this.activity.log(ctx, {
        entityType: "role",
        entityId: role.id,
        action: "created",
        entityLabel: role.name,
        changes: diffChanges(
          {},
          { name: role.name, permissions: role.permissions },
        ),
      });
      return { id: role.id, name: role.name };
    });
  }
}
