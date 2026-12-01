import { ProtectedRoleError, RoleInUseError } from "../errors/domain-error";
import { PERMISSIONS, type Permission } from "../value-objects/permission";

export const OWNER_ROLE_NAME = "Owner";
export const ROLE_NAME_MAX_LENGTH = 50;

export type Role = {
  id: string;
  workspaceId: string;
  name: string;
  permissions: Permission[];
  isSystem: boolean;
};

export type RoleDraft = Pick<Role, "name" | "permissions" | "isSystem">;

/** Role beserta jumlah pemakainya; dasar halaman Pengaturan → Role. */
export type RoleWithUsage = Role & {
  /** Anggota (aktif maupun tidak) yang memakai role ini. */
  memberCount: number;
};

/** Pemakai role yang menahan penghapusan. */
export type RoleUsage = { members: number; pendingInvitations: number };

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

/** Owner bawaan workspace; role custom bernama "Owner" bukan Owner. */
export function isOwnerRole(role: Pick<Role, "name" | "isSystem">): boolean {
  return role.isSystem && role.name === OWNER_ROLE_NAME;
}

/**
 * Permission yang berlaku untuk sebuah role. Owner bawaan selalu punya semua permission
 * walau isi kolomnya berbeda; kode yang tidak dikenal (misal sudah dihapus) diabaikan.
 */
export function effectivePermissions(
  role: Pick<Role, "name" | "isSystem"> & { permissions: readonly string[] },
): Permission[] {
  if (isOwnerRole(role)) return [...PERMISSIONS];
  return PERMISSIONS.filter((code) => role.permissions.includes(code));
}

/** Permission Owner tidak bisa diubah; role lain (termasuk Admin & Member bawaan) bisa. */
export function assertPermissionsEditable(
  role: Pick<Role, "name" | "isSystem">,
): void {
  if (isOwnerRole(role)) throw new ProtectedRoleError("change_permissions");
}

/** Nama role bawaan (Owner, Admin, Member) tetap, agar mudah dikenali semua anggota. */
export function assertRenamable(role: Pick<Role, "isSystem">): void {
  if (role.isSystem) throw new ProtectedRoleError("rename");
}

/** Role bawaan tidak bisa dihapus; role custom hanya bila tidak dipakai siapa pun. */
export function assertDeletable(
  role: Pick<Role, "isSystem">,
  usage: RoleUsage,
): void {
  if (role.isSystem) throw new ProtectedRoleError("delete");
  if (usage.members > 0 || usage.pendingInvitations > 0) {
    throw new RoleInUseError(usage.members, usage.pendingInvitations);
  }
}

/** Nama role dibandingkan tanpa beda huruf besar/kecil: "admin" dianggap sama dengan "Admin". */
export function sameRoleName(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}
