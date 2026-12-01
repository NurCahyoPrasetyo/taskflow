import { PERMISSIONS, type Permission } from "../value-objects/permission";

export const OWNER_ROLE_NAME = "Owner";

export type Role = {
  id: string;
  workspaceId: string;
  name: string;
  permissions: Permission[];
  isSystem: boolean;
};

export type RoleDraft = Pick<Role, "name" | "permissions" | "isSystem">;

/** Role bawaan yang dibuat otomatis untuk setiap workspace baru (prd.md#role--permission). */
export const SYSTEM_ROLES: readonly RoleDraft[] = [
  { name: OWNER_ROLE_NAME, permissions: [...PERMISSIONS], isSystem: true },
  { name: "Admin", permissions: [...PERMISSIONS], isSystem: true },
  {
    name: "Member",
    permissions: ["project.view_all", "task.create", "task.update"],
    isSystem: true,
  },
];

/**
 * Permission yang berlaku untuk sebuah role. Owner bawaan selalu punya semua permission
 * walau isi kolomnya berbeda; kode yang tidak dikenal (misal sudah dihapus) diabaikan.
 */
export function effectivePermissions(
  role: Pick<Role, "name" | "isSystem"> & { permissions: readonly string[] },
): Permission[] {
  if (role.isSystem && role.name === OWNER_ROLE_NAME) return [...PERMISSIONS];
  return PERMISSIONS.filter((code) => role.permissions.includes(code));
}
