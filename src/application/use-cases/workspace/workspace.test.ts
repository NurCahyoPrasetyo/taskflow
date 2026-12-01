import { describe, expect, it } from "vitest";
import { PERMISSIONS } from "@/domain/value-objects/permission";
import { ConflictError, ForbiddenError } from "@/domain/errors/domain-error";
import {
  directTx,
  InMemoryStore,
  userContext,
} from "../../testing/in-memory-repositories";
import { CreateWorkspace } from "./create-workspace";
import { RenameWorkspace } from "./rename-workspace";
import { ResolveRequestContext } from "./resolve-request-context";

function createWorkspace(store: InMemoryStore) {
  return new CreateWorkspace(
    store.workspaceRepository,
    store.roleRepository,
    store.memberRepository,
    store.preferenceRepository,
    store.activityLogger,
    directTx,
  );
}

const resolve = (store: InMemoryStore) =>
  new ResolveRequestContext(store.memberRepository, store.preferenceRepository);

describe("CreateWorkspace", () => {
  it("membuat workspace, role bawaan, dan menjadikan pembuatnya Owner", async () => {
    const store = new InMemoryStore();
    const workspace = await createWorkspace(store).execute(userContext(), {
      name: "  Studio Kreatif ",
    });

    expect(workspace).toMatchObject({
      name: "Studio Kreatif",
      slug: "studio-kreatif",
    });
    expect(store.workspaces[0]?.ownerId).toBe("user-1");
    expect(
      store.roles.map(({ name, workspaceId, isSystem }) => ({
        name,
        workspaceId,
        isSystem,
      })),
    ).toEqual(
      ["Owner", "Admin", "Member"].map((name) => ({
        name,
        workspaceId: workspace.id,
        isSystem: true,
      })),
    );

    const owner = store.roles.find((role) => role.name === "Owner")!;
    expect(store.members).toEqual([
      expect.objectContaining({
        workspaceId: workspace.id,
        userId: "user-1",
        roleId: owner.id,
        status: "active",
      }),
    ]);
    expect(store.defaultWorkspace.get("user-1")).toBe(workspace.id);
    expect(store.activityLogs).toEqual([
      expect.objectContaining({
        workspaceId: workspace.id,
        actorId: "user-1",
        entityType: "workspace",
        entityId: workspace.id,
        action: "created",
        summary: 'User user-1 membuat workspace "Studio Kreatif"',
      }),
    ]);
  });

  it("memberi slug berbeda bila nama sudah dipakai workspace lain", async () => {
    const store = new InMemoryStore();
    await createWorkspace(store).execute(userContext("a"), { name: "Studio" });
    const second = await createWorkspace(store).execute(userContext("b"), {
      name: "Studio",
    });

    expect(second.slug).toBe("studio-2");
  });

  it("mencoba slug lain bila keduluan pendaftar lain dengan nama sama", async () => {
    const store = new InMemoryStore();
    await createWorkspace(store).execute(userContext("a"), { name: "Studio" });
    // Pengecekan pertama belum melihat workspace "studio" yang baru dibuat orang lain.
    const isSlugTaken = store.workspaceRepository.isSlugTaken;
    let checks = 0;
    store.workspaceRepository.isSlugTaken = async (slug) =>
      ++checks === 1 ? false : isSlugTaken(slug);

    const second = await createWorkspace(store).execute(userContext("b"), {
      name: "Studio",
    });

    expect(second.slug).toBe("studio-2");
    expect(store.workspaces).toHaveLength(2);
  });

  it("menolak workspace kedua untuk user yang sama", async () => {
    const store = new InMemoryStore();
    const create = createWorkspace(store);
    await create.execute(userContext(), { name: "Pertama" });

    await expect(
      create.execute(userContext(), { name: "Kedua" }),
    ).rejects.toBeInstanceOf(ConflictError);
    expect(store.workspaces).toHaveLength(1);
    expect(store.activityLogs).toHaveLength(1);
  });

  it("menolak nama kosong", async () => {
    await expect(
      createWorkspace(new InMemoryStore()).execute(userContext(), {
        name: "   ",
      }),
    ).rejects.toThrow("Nama workspace wajib diisi.");
  });
});

describe("ResolveRequestContext", () => {
  it("null untuk user yang belum punya workspace", async () => {
    expect(
      await resolve(new InMemoryStore()).execute(userContext()),
    ).toBeNull();
  });

  it("berisi workspace, member, role, dan permission Owner setelah onboarding", async () => {
    const store = new InMemoryStore();
    const workspace = await createWorkspace(store).execute(userContext(), {
      name: "Studio",
    });

    const ctx = await resolve(store).execute(userContext());

    expect(ctx).toMatchObject({
      workspaceId: workspace.id,
      workspaceName: "Studio",
      memberId: store.members[0]!.id,
      roleId: store.roles.find((role) => role.name === "Owner")!.id,
      permissions: [...PERMISSIONS],
    });
  });

  it("memakai workspace pilihan user bila ia anggota di sana", async () => {
    const store = new InMemoryStore();
    store.addWorkspace("user-1", "Owner");
    const second = store.addWorkspace("user-1", "Member");
    store.defaultWorkspace.set("user-1", second.workspaceId);

    const ctx = await resolve(store).execute(userContext());

    expect(ctx?.workspaceId).toBe(second.workspaceId);
    expect(ctx?.can("client.manage")).toBe(false);
  });
});

describe("RenameWorkspace", () => {
  it("mengubah nama workspace dari konteks, bukan workspace lain", async () => {
    const store = new InMemoryStore();
    const other = store.addWorkspace("user-2", "Owner");
    const ctx = store.addWorkspace("user-1", "Admin");

    const result = await new RenameWorkspace(
      store.workspaceRepository,
      store.activityLogger,
      directTx,
    ).execute(ctx, { name: "Nama Baru" });

    expect(result).toEqual({ name: "Nama Baru", changed: true });
    expect(store.workspaces.find((w) => w.id === ctx.workspaceId)?.name).toBe(
      "Nama Baru",
    );
    expect(store.workspaces.find((w) => w.id === other.workspaceId)?.name).toBe(
      "Workspace user-2",
    );
    expect(new Set(store.workspaceIdsUsed)).toEqual(new Set([ctx.workspaceId]));
    expect(store.activityLogs).toEqual([
      expect.objectContaining({
        workspaceId: ctx.workspaceId,
        entityType: "workspace",
        entityId: ctx.workspaceId,
        action: "updated",
        summary:
          'User user-1 mengubah nama workspace dari "Workspace user-1" menjadi "Nama Baru"',
        changes: { name: { before: "Workspace user-1", after: "Nama Baru" } },
      }),
    ]);
  });

  it("tidak menulis bila nama sama", async () => {
    const store = new InMemoryStore();
    const ctx = store.addWorkspace("user-1", "Owner");

    const result = await new RenameWorkspace(
      store.workspaceRepository,
      store.activityLogger,
      directTx,
    ).execute(ctx, { name: ctx.workspaceName });

    expect(result.changed).toBe(false);
    expect(store.workspaceIdsUsed).toEqual([]);
    expect(store.activityLogs).toEqual([]);
  });

  it("Member tanpa workspace.manage ditolak", async () => {
    const store = new InMemoryStore();
    const ctx = store.addWorkspace("user-1", "Member");

    await expect(
      new RenameWorkspace(
        store.workspaceRepository,
        store.activityLogger,
        directTx,
      ).execute(ctx, {
        name: "Nama Baru",
      }),
    ).rejects.toBeInstanceOf(ForbiddenError);
    expect(store.workspaces[0]?.name).toBe("Workspace user-1");
    expect(store.activityLogs).toEqual([]);
  });
});
