import {
  effectivePermissions,
  type Role,
  type RoleDraft,
} from "@/domain/entities/role";
import type { RoleRepository } from "@/domain/repositories/role-repository";
import type { Database } from "../db/client";
import { executor } from "../db/drizzle-transaction-runner";
import { role } from "../db/schema";

export class DrizzleRoleRepository implements RoleRepository {
  constructor(private readonly db: Database) {}

  async createMany(
    workspaceId: string,
    roles: readonly RoleDraft[],
  ): Promise<Role[]> {
    const rows = await executor(this.db)
      .insert(role)
      .values(roles.map((draft) => ({ ...draft, workspaceId })))
      .returning({
        id: role.id,
        workspaceId: role.workspaceId,
        name: role.name,
        permissions: role.permissions,
        isSystem: role.isSystem,
      });
    return rows.map((row) => ({
      ...row,
      permissions: effectivePermissions(row),
    }));
  }
}
