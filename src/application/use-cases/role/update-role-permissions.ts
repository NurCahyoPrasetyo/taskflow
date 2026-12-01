import { diffChanges } from "@/domain/entities/activity";
import { assertPermissionsEditable } from "@/domain/entities/role";
import { NotFoundError } from "@/domain/errors/domain-error";
import type { RoleRepository } from "@/domain/repositories/role-repository";
import type { RequestContext } from "../../context/request-context";
import {
  updateRolePermissionsSchema,
  type UpdateRolePermissionsInput,
} from "../../dto/role";
import type { ActivityLogger } from "../../ports/activity-logger";
import type { TransactionRunner } from "../../ports/transaction-runner";

/**
 * Simpan tabel centang permission. Semua role disimpan dalam satu transaksi; role yang
 * isinya sama tidak ditulis. Permission Owner tidak bisa diubah.
 */
export class UpdateRolePermissions {
  constructor(
    private readonly roles: RoleRepository,
    private readonly activity: ActivityLogger,
    private readonly tx: TransactionRunner,
  ) {}

  async execute(
    ctx: RequestContext,
    input: UpdateRolePermissionsInput,
  ): Promise<{ changed: number }> {
    const data = updateRolePermissionsSchema.parse(input);
    ctx.require("member.manage");
    const { workspaceId } = ctx;

    return this.tx.run(async () => {
      let changed = 0;
      for (const { roleId, permissions } of data.roles) {
        const role = await this.roles.findById(workspaceId, roleId);
        if (!role) throw new NotFoundError("role", roleId);
        assertPermissionsEditable(role);

        const changes = diffChanges(
          { permissions: role.permissions },
          { permissions },
        );
        if (!changes.permissions) continue;

        await this.roles.updatePermissions(workspaceId, role.id, permissions);
        await this.activity.log(ctx, {
          entityType: "role",
          entityId: role.id,
          action: "updated",
          entityLabel: role.name,
          changes,
        });
        changed++;
      }
      return { changed };
    });
  }
}
