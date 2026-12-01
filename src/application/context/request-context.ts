import type { Membership } from "@/domain/entities/member";
import type { ProjectVisibility } from "@/domain/entities/project";
import { effectivePermissions, isOwnerRole } from "@/domain/entities/role";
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
  /** Role user adalah Owner bawaan; hanya Owner yang boleh mengatur Owner lain. */
  isOwner: boolean;
  permissions: readonly Permission[];
  can(permission: Permission): boolean;
  /** Melempar `ForbiddenError` bila role user tidak punya permission ini. */
  require(permission: Permission): void;
};

export function createRequestContext(
  userContext: UserContext,
  membership: Membership,
): RequestContext {
  const role = { name: membership.roleName, isSystem: membership.roleIsSystem };
  const permissions = effectivePermissions({
    ...role,
    permissions: membership.rolePermissions,
  });
  const can = (permission: Permission) => permissions.includes(permission);

  return {
    ...userContext,
    workspaceId: membership.workspaceId,
    workspaceName: membership.workspaceName,
    memberId: membership.memberId,
    roleId: membership.roleId,
    isOwner: isOwnerRole(role),
    permissions,
    can,
    require(permission) {
      if (!can(permission)) throw new ForbiddenError(permission);
    },
  };
}

/**
 * Project yang boleh dilihat user di konteks ini. Tanpa `project.view_all`, query project
 * dan task dibatasi ke project tempat user menjadi project member.
 */
export function projectVisibility(ctx: RequestContext): ProjectVisibility {
  return ctx.can("project.view_all")
    ? { scope: "all" }
    : { scope: "member", userId: ctx.user.id };
}
