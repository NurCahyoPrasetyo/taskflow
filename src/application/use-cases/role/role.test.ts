import { describe, expect, it } from "vitest";
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ProtectedRoleError,
  RoleInUseError,
} from "@/domain/errors/domain-error";
import { PERMISSIONS } from "@/domain/value-objects/permission";
import { directTx, InMemoryStore } from "../../testing/in-memory-repositories";
import { CreateRole } from "./create-role";
import { DeleteRole } from "./delete-role";
import { ListRoles } from "./list-roles";
import { RenameRole } from "./rename-role";
import { UpdateRolePermissions } from "./update-role-permissions";

const roleUseCases = (store: InMemoryStore) => {
  const deps = [store.roleRepository, store.activityLogger, directTx] as const;
  return {
    list: new ListRoles(store.roleRepository),
    create: new CreateRole(...deps),
    rename: new RenameRole(...deps),
    update: new UpdateRolePermissions(...deps),
    remove: new DeleteRole(...deps),
  };
};

function setup(roleName: "Owner" | "Admin" | "Member" = "Admin") {
  const store = new InMemoryStore();
  const ctx = store.addWorkspace("user-1", roleName);
  const roleId = (name: string) =>
    store.roles.find(
      (r) => r.workspaceId === ctx.workspaceId && r.name === name,
    )!.id;
  return { store, ctx, roleId, ...roleUseCases(store) };
}

describe("ListRoles", () => {
  it("role bawaan di atas, Owner terkunci, beserta jumlah anggota", async () => {
    const { store, ctx, create, list } = setup("Owner");
    await create.execute(ctx, { name: "Viewer" });
    await create.execute(ctx, { name: "Akuntan" });
    store.addMember(ctx.workspaceId, "user-2", "Member");

    const result = await list.execute(ctx);

    expect(result.canManage).toBe(true);
    expect(
      result.roles.map(({ name, isOwner, memberCount }) => ({
        name,
        isOwner,
        memberCount,
      })),
    ).toEqual([
      { name: "Owner", isOwner: true, memberCount: 1 },
      { name: "Admin", isOwner: false, memberCount: 0 },
      { name: "Member", isOwner: false, memberCount: 1 },
      { name: "Akuntan", isOwner: false, memberCount: 0 },
      { name: "Viewer", isOwner: false, memberCount: 0 },
    ]);
  });

  it("Member boleh melihat tetapi tidak boleh mengubah", async () => {
    const { ctx, list } = setup("Member");
    const result = await list.execute(ctx);
    expect(result.canManage).toBe(false);
    expect(result.roles).toHaveLength(3);
  });
});

describe("CreateRole", () => {
  it("membuat role custom tanpa permission dan mencatat log", async () => {
    const { store, ctx, create } = setup();

    const role = await create.execute(ctx, { name: "  Viewer " });

    expect(role.name).toBe("Viewer");
    expect(store.roles.find((r) => r.id === role.id)).toMatchObject({
      workspaceId: ctx.workspaceId,
      permissions: [],
      isSystem: false,
    });
    expect(store.activityLogs).toEqual([
      expect.objectContaining({
        entityType: "role",
        entityId: role.id,
        action: "created",
        summary: 'User user-1 membuat role "Viewer"',
      }),
    ]);
  });

  it("menolak nama yang sudah dipakai, tanpa beda huruf besar/kecil", async () => {
    const { store, ctx, create } = setup();
    await expect(create.execute(ctx, { name: "admin" })).rejects.toBeInstanceOf(
      ConflictError,
    );
    expect(store.activityLogs).toEqual([]);
  });

  it("nama role di workspace lain tidak bentrok", async () => {
    const { store, ctx, create } = setup();
    const other = store.addWorkspace("user-2", "Owner");
    await roleUseCases(store).create.execute(other, { name: "Viewer" });

    await expect(
      create.execute(ctx, { name: "Viewer" }),
    ).resolves.toMatchObject({ name: "Viewer" });
  });

  it("Member tanpa member.manage ditolak", async () => {
    const { store, ctx, create } = setup("Member");
    await expect(
      create.execute(ctx, { name: "Viewer" }),
    ).rejects.toBeInstanceOf(ForbiddenError);
    expect(store.roles.filter((r) => !r.isSystem)).toEqual([]);
  });
});

describe("UpdateRolePermissions", () => {
  it("mengubah permission Member dan mencatat sebelum/sesudah", async () => {
    const { store, ctx, roleId, update } = setup();

    const result = await update.execute(ctx, {
      roles: [
        {
          roleId: roleId("Member"),
          permissions: ["task.update", "task.create"],
        },
      ],
    });

    expect(result).toEqual({ changed: 1 });
    expect(
      store.roles.find((r) => r.id === roleId("Member"))?.permissions,
    ).toEqual(["task.create", "task.update"]);
    expect(store.activityLogs).toEqual([
      expect.objectContaining({
        entityType: "role",
        entityId: roleId("Member"),
        action: "updated",
        summary: 'User user-1 mengubah akses role "Member"',
        changes: {
          permissions: {
            before: ["project.view_all", "task.create", "task.update"],
            after: ["task.create", "task.update"],
          },
        },
      }),
    ]);
  });

  it("role yang isinya sama tidak ditulis dan tidak dicatat", async () => {
    const { store, ctx, roleId, update } = setup();

    const result = await update.execute(ctx, {
      roles: [
        { roleId: roleId("Admin"), permissions: [...PERMISSIONS].reverse() },
      ],
    });

    expect(result).toEqual({ changed: 0 });
    expect(store.activityLogs).toEqual([]);
  });

  it("permission Owner tidak bisa diubah, termasuk oleh Owner sendiri", async () => {
    const { store, ctx, roleId, update } = setup("Owner");

    await expect(
      update.execute(ctx, {
        roles: [
          { roleId: roleId("Member"), permissions: [] },
          { roleId: roleId("Owner"), permissions: [] },
        ],
      }),
    ).rejects.toBeInstanceOf(ProtectedRoleError);
    expect(store.activityLogs.map((log) => log.entityId)).toEqual([
      roleId("Member"),
    ]);
  });

  it("role dari workspace lain dianggap tidak ada", async () => {
    const { store, ctx, update } = setup();
    const other = store.addWorkspace("user-2", "Owner");
    const otherMember = store.roles.find(
      (r) => r.workspaceId === other.workspaceId && r.name === "Member",
    )!;

    await expect(
      update.execute(ctx, {
        roles: [{ roleId: otherMember.id, permissions: [] }],
      }),
    ).rejects.toBeInstanceOf(NotFoundError);
    expect(otherMember.permissions).toHaveLength(3);
  });

  it("menolak kode permission yang tidak dikenal", async () => {
    const { ctx, roleId, update } = setup();
    await expect(
      update.execute(ctx, {
        roles: [
          // @ts-expect-error kode tidak ada di PERMISSIONS
          { roleId: roleId("Member"), permissions: ["root.access"] },
        ],
      }),
    ).rejects.toThrow();
  });

  it("Member tanpa member.manage ditolak", async () => {
    const { ctx, roleId, update } = setup("Member");
    await expect(
      update.execute(ctx, {
        roles: [{ roleId: roleId("Member"), permissions: [...PERMISSIONS] }],
      }),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });

  it("permission baru langsung berlaku di konteks berikutnya", async () => {
    const { store, ctx, roleId, update } = setup();
    const member = store.addMember(ctx.workspaceId, "user-2", "Member");
    expect(member.can("project.view_all")).toBe(true);

    await update.execute(ctx, {
      roles: [
        {
          roleId: roleId("Member"),
          permissions: ["task.create", "task.update"],
        },
      ],
    });

    const fresh = store.contextOf(
      store.members.find((m) => m.userId === "user-2")!,
    );
    expect(fresh.can("project.view_all")).toBe(false);
  });
});

describe("RenameRole", () => {
  it("mengganti nama role custom dan mencatat nama lama/baru", async () => {
    const { store, ctx, create, rename } = setup();
    const role = await create.execute(ctx, { name: "Viewer" });

    const result = await rename.execute(ctx, {
      roleId: role.id,
      name: "Pengamat",
    });

    expect(result).toEqual({ name: "Pengamat", changed: true });
    expect(store.activityLogs.at(-1)).toMatchObject({
      action: "updated",
      summary:
        'User user-1 mengubah nama role dari "Viewer" menjadi "Pengamat"',
    });
  });

  it("role bawaan tidak bisa diganti nama", async () => {
    const { ctx, roleId, rename } = setup();
    await expect(
      rename.execute(ctx, { roleId: roleId("Member"), name: "Anggota" }),
    ).rejects.toBeInstanceOf(ProtectedRoleError);
  });

  it("menolak nama role lain", async () => {
    const { ctx, create, rename } = setup();
    const role = await create.execute(ctx, { name: "Viewer" });
    await expect(
      rename.execute(ctx, { roleId: role.id, name: "MEMBER" }),
    ).rejects.toBeInstanceOf(ConflictError);
  });
});

describe("DeleteRole", () => {
  it("menghapus role custom yang tidak dipakai dan mencatat log", async () => {
    const { store, ctx, create, remove } = setup();
    const role = await create.execute(ctx, { name: "Viewer" });
    store.invitations.push({ roleId: role.id, status: "accepted" });

    await remove.execute(ctx, { roleId: role.id });

    expect(store.roles.some((r) => r.id === role.id)).toBe(false);
    expect(store.invitations).toEqual([]);
    expect(store.activityLogs.at(-1)).toMatchObject({
      entityType: "role",
      entityId: role.id,
      action: "deleted",
      summary: 'User user-1 menghapus role "Viewer"',
    });
  });

  it("role yang masih dipakai anggota tidak bisa dihapus", async () => {
    const { store, ctx, create, remove } = setup();
    const role = await create.execute(ctx, { name: "Viewer" });
    store.addMember(ctx.workspaceId, "user-2", "Viewer");

    await expect(remove.execute(ctx, { roleId: role.id })).rejects.toEqual(
      new RoleInUseError(1, 0),
    );
    expect(store.roles.some((r) => r.id === role.id)).toBe(true);
    expect(store.activityLogs).toHaveLength(1);
  });

  it("role yang ada di undangan tertunda tidak bisa dihapus", async () => {
    const { store, ctx, create, remove } = setup();
    const role = await create.execute(ctx, { name: "Viewer" });
    store.invitations.push({ roleId: role.id, status: "pending" });

    await expect(
      remove.execute(ctx, { roleId: role.id }),
    ).rejects.toBeInstanceOf(RoleInUseError);
  });

  it("role bawaan tidak bisa dihapus", async () => {
    const { ctx, roleId, remove } = setup();
    await expect(
      remove.execute(ctx, { roleId: roleId("Admin") }),
    ).rejects.toBeInstanceOf(ProtectedRoleError);
  });

  it("Member tanpa member.manage ditolak", async () => {
    const { store, ctx, remove } = setup("Member");
    const custom = await roleUseCases(store).create.execute(
      store.addMember(ctx.workspaceId, "owner", "Owner"),
      { name: "Viewer" },
    );
    await expect(
      remove.execute(ctx, { roleId: custom.id }),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });
});
