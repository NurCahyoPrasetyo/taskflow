import type { Membership } from "@/domain/entities/member";
import { effectivePermissions } from "@/domain/entities/role";
import { ForbiddenError } from "@/domain/errors/domain-error";
import type { Permission } from "@/domain/value-objects/permission";
import type { AuthSession, AuthUser } from "../ports/auth-service";

/** Siapa yang sedang login. Dipakai use case yang berjalan sebelum ada workspace (onboarding). */
export type UserContext = {
  user: AuthUser;
  session: AuthSession;
};

/**
 * Konteks setiap use case di dalam workspace. Query wajib memakai `workspaceId` dari sini,
 * bukan dari input pengguna.
 */
export type RequestContext = UserContext & {
  workspaceId: string;
  workspaceName: string;
  memberId: string;
  roleId: string;
  permissions: readonly Permission[];
  can(permission: Permission): boolean;
  /** Melempar `ForbiddenError` bila role user tidak punya permission ini. */
  require(permission: Permission): void;
};

export function createRequestContext(
  userContext: UserContext,
  membership: Membership,
): RequestContext {
  const permissions = effectivePermissions({
    name: membership.roleName,
    isSystem: membership.roleIsSystem,
    permissions: membership.rolePermissions,
  });
  const can = (permission: Permission) => permissions.includes(permission);

  return {
    ...userContext,
    workspaceId: membership.workspaceId,
    workspaceName: membership.workspaceName,
    memberId: membership.memberId,
    roleId: membership.roleId,
    permissions,
    can,
    require(permission) {
      if (!can(permission)) throw new ForbiddenError(permission);
    },
  };
}
