import { describe, expect, it } from "vitest";
import { ProtectedRoleError, RoleInUseError } from "../errors/domain-error";
import { PERMISSIONS } from "../value-objects/permission";
import {
  assertDeletable,
  assertPermissionsEditable,
  assertRenamable,
  effectivePermissions,
  isOwnerRole,
  OWNER_ROLE_NAME,
  sameRoleName,
  SYSTEM_ROLES,
} from "./role";

const systemRole = (name: string) =>
  SYSTEM_ROLES.find((role) => role.name === name)!;

describe("role bawaan", () => {
  it("terdiri dari Owner, Admin, dan Member", () => {
    expect(SYSTEM_ROLES.map((role) => role.name)).toEqual([
      "Owner",
      "Admin",
      "Member",
    ]);
    expect(SYSTEM_ROLES.every((role) => role.isSystem)).toBe(true);
  });

  it("Owner dan Admin punya semua permission", () => {
    expect(systemRole("Owner").permissions).toEqual([...PERMISSIONS]);
    expect(systemRole("Admin").permissions).toEqual([...PERMISSIONS]);
  });

  it("Member hanya melihat project dan membuat/mengubah tugas", () => {
    expect(systemRole("Member").permissions).toEqual([
      "project.view_all",
      "task.create",
      "task.update",
    ]);
  });
});

describe("effectivePermissions", () => {
  it("Owner bawaan selalu punya semua permission walau isinya dikurangi", () => {
    expect(
      effectivePermissions({
        name: OWNER_ROLE_NAME,
        isSystem: true,
        permissions: [],
      }),
    ).toEqual([...PERMISSIONS]);
  });

  it("role custom bernama Owner tidak mendapat semua permission", () => {
    expect(
      effectivePermissions({
        name: OWNER_ROLE_NAME,
        isSystem: false,
        permissions: ["task.create"],
      }),
    ).toEqual(["task.create"]);
  });

  it("mengabaikan kode yang tidak dikenal", () => {
    expect(
      effectivePermissions({
        name: "Viewer",
        isSystem: false,
        permissions: ["task.update", "kode.lama"],
      }),
    ).toEqual(["task.update"]);
  });
});

describe("aturan ubah role", () => {
  const owner = { name: OWNER_ROLE_NAME, isSystem: true };
  const member = { name: "Member", isSystem: true };
  const custom = { name: "Viewer", isSystem: false };
  const unused = { members: 0, pendingInvitations: 0 };

  it("permission Owner terkunci, Admin/Member/custom bisa diubah", () => {
    expect(isOwnerRole(owner)).toBe(true);
    expect(() => assertPermissionsEditable(owner)).toThrow(ProtectedRoleError);
    expect(() => assertPermissionsEditable(member)).not.toThrow();
    expect(() => assertPermissionsEditable(custom)).not.toThrow();
  });

  it("hanya role custom yang bisa diganti nama", () => {
    expect(() => assertRenamable(member)).toThrow(ProtectedRoleError);
    expect(() => assertRenamable(custom)).not.toThrow();
  });

  it("role custom bisa dihapus hanya bila tidak dipakai", () => {
    expect(() => assertDeletable(owner, unused)).toThrow(ProtectedRoleError);
    expect(() => assertDeletable(custom, unused)).not.toThrow();
    expect(() =>
      assertDeletable(custom, { members: 2, pendingInvitations: 0 }),
    ).toThrow(RoleInUseError);
    expect(() =>
      assertDeletable(custom, { members: 0, pendingInvitations: 1 }),
    ).toThrow(RoleInUseError);
  });

  it("nama role dibandingkan tanpa beda huruf besar/kecil", () => {
    expect(sameRoleName(" admin", "Admin")).toBe(true);
    expect(sameRoleName("Admin", "Admins")).toBe(false);
  });
});
