import type { Role, RoleDraft } from "../entities/role";

export interface RoleRepository {
  createMany(workspaceId: string, roles: readonly RoleDraft[]): Promise<Role[]>;
}
