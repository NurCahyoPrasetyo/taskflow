import { describe, expect, it } from "vitest";
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from "@/domain/errors/domain-error";
import type { CreateClientInput } from "../../dto/client";
import { directTx, InMemoryStore } from "../../testing/in-memory-repositories";
import { CreateClient } from "../client/create-client";
import { CreateProject } from "../project/create-project";
import { CreateTask } from "../task/create-task";
import { SetUpFirstProject } from "./set-up-first-project";

function useCases(store: InMemoryStore) {
  const createProject = new CreateProject(
    store.clientRepository,
    store.projectRepository,
    store.activityLogger,
    directTx,
  );
  const createTask = new CreateTask(
    store.projectRepository,
    store.taskRepository,
    store.labelRepository,
    store.activityLogger,
    directTx,
  );
  return {
    createClient: new CreateClient(
      store.clientRepository,
      store.activityLogger,
      directTx,
    ),
    createProject,
    createTask,
    setUpFirstProject: new SetUpFirstProject(
      createProject,
      createTask,
      directTx,
    ),
  };
}

describe("CreateClient", () => {
  it("menyimpan client di workspace dari konteks", async () => {
    const store = new InMemoryStore();
    const ctx = store.addWorkspace("user-1", "Owner");

    const client = await useCases(store).createClient.execute(ctx, {
      name: "PT Nusantara Digital",
      code: " nusa ",
    });

    expect(client).toMatchObject({
      code: "NUSA",
      name: "PT Nusantara Digital",
    });
    expect(store.clients[0]?.workspaceId).toBe(ctx.workspaceId);
    expect(new Set(store.workspaceIdsUsed)).toEqual(new Set([ctx.workspaceId]));
    expect(store.activityLogs).toEqual([
      expect.objectContaining({
        workspaceId: ctx.workspaceId,
        actorId: "user-1",
        entityType: "client",
        entityId: client.id,
        action: "created",
        summary: 'User user-1 menambahkan client "PT Nusantara Digital"',
        changes: {
          code: { before: null, after: "NUSA" },
          name: { before: null, after: "PT Nusantara Digital" },
          isActive: { before: null, after: true },
        },
      }),
    ]);
  });

  it("mengabaikan workspaceId dari input", async () => {
    const store = new InMemoryStore();
    const other = store.addWorkspace("user-2", "Owner");
    const ctx = store.addWorkspace("user-1", "Owner");

    await useCases(store).createClient.execute(ctx, {
      name: "Internal",
      workspaceId: other.workspaceId,
    } as CreateClientInput);

    expect(store.clients[0]?.workspaceId).toBe(ctx.workspaceId);
  });

  it("membuat kode dari nama bila kosong, diberi angka bila bentrok", async () => {
    const store = new InMemoryStore();
    const ctx = store.addWorkspace("user-1", "Owner");
    const { createClient } = useCases(store);

    const first = await createClient.execute(ctx, { name: "Nusantara" });
    const second = await createClient.execute(ctx, { name: "Nusa Indah" });

    expect([first.code, second.code]).toEqual(["NUSA", "NUSA2"]);
  });

  it("kode yang sama boleh dipakai di workspace lain", async () => {
    const store = new InMemoryStore();
    const a = store.addWorkspace("user-1", "Owner");
    const b = store.addWorkspace("user-2", "Owner");
    const { createClient } = useCases(store);

    await createClient.execute(a, { name: "A", code: "NUSA" });
    await expect(
      createClient.execute(b, { name: "B", code: "NUSA" }),
    ).resolves.toMatchObject({ code: "NUSA" });
  });

  it("menolak kode yang diketik bila sudah dipakai", async () => {
    const store = new InMemoryStore();
    const ctx = store.addWorkspace("user-1", "Owner");
    const { createClient } = useCases(store);
    await createClient.execute(ctx, { name: "A", code: "NUSA" });

    await expect(
      createClient.execute(ctx, { name: "B", code: "nusa" }),
    ).rejects.toBeInstanceOf(ConflictError);
  });

  it("Member tanpa client.manage ditolak", async () => {
    const store = new InMemoryStore();
    const ctx = store.addWorkspace("user-1", "Member");

    await expect(
      useCases(store).createClient.execute(ctx, { name: "A" }),
    ).rejects.toBeInstanceOf(ForbiddenError);
    expect(store.clients).toEqual([]);
    expect(store.activityLogs).toEqual([]);
  });
});

describe("CreateProject & CreateTask", () => {
  it("client dari workspace lain dianggap tidak ada", async () => {
    const store = new InMemoryStore();
    const other = store.addWorkspace("user-2", "Owner");
    const ctx = store.addWorkspace("user-1", "Owner");
    const { createClient, createProject } = useCases(store);
    const foreign = await createClient.execute(other, { name: "Rahasia" });

    await expect(
      createProject.execute(ctx, { clientId: foreign.id, name: "Curi" }),
    ).rejects.toBeInstanceOf(NotFoundError);
    expect(store.projects).toEqual([]);
  });

  it("project dari workspace lain dianggap tidak ada", async () => {
    const store = new InMemoryStore();
    const other = store.addWorkspace("user-2", "Owner");
    const ctx = store.addWorkspace("user-1", "Owner");
    const { createClient, createProject, createTask } = useCases(store);
    const client = await createClient.execute(other, { name: "Rahasia" });
    const project = await createProject.execute(other, {
      clientId: client.id,
      name: "Web",
    });

    await expect(
      createTask.execute(ctx, { projectId: project.id, title: "Curi" }),
    ).rejects.toBeInstanceOf(NotFoundError);
    expect(store.tasks).toEqual([]);
  });
});

describe("SetUpFirstProject", () => {
  it("membuat project dan tugas pertama milik user di workspace konteks", async () => {
    const store = new InMemoryStore();
    const ctx = store.addWorkspace("user-1", "Owner");
    const { createClient, setUpFirstProject } = useCases(store);
    const client = await createClient.execute(ctx, { name: "Nusantara" });

    const result = await setUpFirstProject.execute(ctx, {
      clientId: client.id,
      projectName: "Website Company Profile",
      taskTitle: "Kumpulkan materi",
    });

    expect(result.project).toMatchObject({
      clientId: client.id,
      slug: "website-company-profile",
    });
    expect(result.task).toMatchObject({
      projectId: result.project.id,
      title: "Kumpulkan materi",
      status: "todo",
    });
    expect(store.projects[0]?.workspaceId).toBe(ctx.workspaceId);
    expect(store.tasks[0]).toMatchObject({
      workspaceId: ctx.workspaceId,
      assigneeId: "user-1",
      priority: 2,
      position: 1,
    });
    expect(new Set(store.workspaceIdsUsed)).toEqual(new Set([ctx.workspaceId]));
    expect(
      store.activityLogs.map(({ entityType, action, summary }) => ({
        entityType,
        action,
        summary,
      })),
    ).toEqual([
      {
        entityType: "client",
        action: "created",
        summary: 'User user-1 menambahkan client "Nusantara"',
      },
      {
        entityType: "project",
        action: "created",
        summary: 'User user-1 membuat project "Website Company Profile"',
      },
      {
        entityType: "task",
        action: "created",
        summary: 'User user-1 membuat tugas "Kumpulkan materi"',
      },
    ]);
  });

  it("tugas boleh dikosongkan", async () => {
    const store = new InMemoryStore();
    const ctx = store.addWorkspace("user-1", "Owner");
    const { createClient, setUpFirstProject } = useCases(store);
    const client = await createClient.execute(ctx, { name: "Nusantara" });

    const result = await setUpFirstProject.execute(ctx, {
      clientId: client.id,
      projectName: "Web",
      taskTitle: "  ",
    });

    expect(result.task).toBeNull();
    expect(store.tasks).toEqual([]);
  });

  it("Member tanpa project.manage ditolak", async () => {
    const store = new InMemoryStore();
    const ctx = store.addWorkspace("user-1", "Member");
    const client = store.addClient(ctx.workspaceId, {
      code: "NUSA",
      name: "Nusantara",
    });

    await expect(
      useCases(store).setUpFirstProject.execute(ctx, {
        clientId: client.id,
        projectName: "Web",
      }),
    ).rejects.toBeInstanceOf(ForbiddenError);
    expect(store.projects).toEqual([]);
  });
});
