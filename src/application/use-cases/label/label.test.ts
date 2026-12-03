import { describe, expect, it } from "vitest";
import { ConflictError, ForbiddenError } from "@/domain/errors/domain-error";
import { directTx, InMemoryStore } from "../../testing/in-memory-repositories";
import { CreateLabel } from "./create-label";
import { DeleteLabel } from "./delete-label";
import { ListLabels } from "./list-labels";
import { UpdateLabel } from "./update-label";

function setup(roleName: "Owner" | "Admin" | "Member" = "Admin") {
  const store = new InMemoryStore();
  const ctx = store.addWorkspace("user-1", roleName);
  const deps = [store.labelRepository, store.activityLogger, directTx] as const;
  return {
    store,
    ctx,
    create: new CreateLabel(...deps),
    update: new UpdateLabel(...deps),
    remove: new DeleteLabel(...deps),
    list: new ListLabels(store.labelRepository),
  };
}

describe("label", () => {
  it("tambah dan ubah label tercatat; nama dobel tanpa beda huruf besar/kecil ditolak", async () => {
    const { store, ctx, create, update } = setup();

    const bug = await create.execute(ctx, { name: " bug ", color: "#DC2626" });
    expect(bug).toMatchObject({ name: "bug", color: "#dc2626" });
    await expect(create.execute(ctx, { name: "BUG" })).rejects.toThrow(
      ConflictError,
    );

    const feature = await create.execute(ctx, { name: "feature" });
    await expect(
      update.execute(ctx, { labelId: feature.id, name: "Bug" }),
    ).rejects.toThrow(ConflictError);
    await expect(
      update.execute(ctx, { labelId: bug.id, name: "bug", color: "#dc2626" }),
    ).resolves.toEqual({ name: "bug", changed: false });
    await update.execute(ctx, {
      labelId: bug.id,
      name: "Bug",
      color: "#dc2626",
    });

    expect(store.activityLogs.map((l) => l.summary)).toEqual([
      'User user-1 membuat label "bug"',
      'User user-1 membuat label "feature"',
      'User user-1 mengubah nama label dari "bug" menjadi "Bug"',
    ]);
  });

  it("hapus label melepasnya dari tugas; daftar menghitung pemakaian", async () => {
    const { store, ctx, remove, list } = setup();
    const bug = store.addLabel(ctx.workspaceId, "bug");
    const client = store.addClient(ctx.workspaceId, { code: "A", name: "A" });
    const project = store.addProject(ctx.workspaceId, {
      clientId: client.id,
      name: "P",
    });
    const task = store.addTask(ctx.workspaceId, {
      projectId: project.id,
      title: "T",
      createdBy: "user-1",
    });
    store.taskLabels.push({ taskId: task.id, labelId: bug.id });

    await expect(list.execute(ctx)).resolves.toMatchObject({
      labels: [{ name: "bug", taskCount: 1 }],
      canManage: true,
    });
    await remove.execute(ctx, { labelId: bug.id });

    expect(store.labels).toHaveLength(0);
    expect(store.taskLabels).toHaveLength(0);
    expect(store.activityLogs.at(-1)!.summary).toBe(
      'User user-1 menghapus label "bug"',
    );
  });

  it("Member bisa melihat tetapi tidak bisa mengubah label", async () => {
    const { ctx, create, list } = setup("Member");
    await expect(list.execute(ctx)).resolves.toMatchObject({
      canManage: false,
    });
    await expect(create.execute(ctx, { name: "bug" })).rejects.toThrow(
      ForbiddenError,
    );
  });
});
