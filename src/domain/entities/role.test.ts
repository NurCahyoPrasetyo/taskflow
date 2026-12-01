import { describe, expect, it } from "vitest";
import { PERMISSIONS } from "../value-objects/permission";
import { effectivePermissions, OWNER_ROLE_NAME, SYSTEM_ROLES } from "./role";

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
