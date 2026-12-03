import { describe, expect, it } from "vitest";
import {
  ForbiddenError,
  NotFoundError,
  QuickAddProjectRequiredError,
} from "@/domain/errors/domain-error";
import {
  directTx,
  FakeClock,
  InMemoryStore,
} from "../../testing/in-memory-repositories";
import { CreateLabel } from "../label/create-label";
import { CreateTask } from "./create-task";
import { GetQuickAddOptions } from "./get-quick-add-options";
import { QuickAddTask } from "./quick-add-task";

// 2026-12-03 10:00 WIB.
const NOW = new Date("2026-12-03T03:00:00Z");

function setup(roleName: "Owner" | "Admin" | "Member" = "Owner") {
  const store = new InMemoryStore();
  const ctx = store.addWorkspace("user-1", roleName);
  const boss = store.addClient(ctx.workspaceId, { code: "BOSS", name: "Boss" });
  const sarfat = store.addClient(ctx.workspaceId, {
    code: "SRF",
    name: "Sarfat",
  });
  const catalog = store.addProject(ctx.workspaceId, {
    clientId: boss.id,
    name: "Boss Catalog",
    slug: "boss-catalog",
  });
  store.projectAliases.push({
    workspaceId: ctx.workspaceId,
    projectId: catalog.id,
    alias: "bsc",
  });
  const procure = store.addProject(ctx.workspaceId, {
    clientId: sarfat.id,
    name: "Procure-sign",
  });
  const inventory = store.addProject(ctx.workspaceId, {
    clientId: sarfat.id,
    name: "Inventory",
  });
  const bug = store.addLabel(ctx.workspaceId, "Bug");

  const log = store.activityLogger;
  const createTask = new CreateTask(
    store.projectRepository,
    store.taskRepository,
    store.labelRepository,
    log,
    directTx,
  );
  const quickAdd = new QuickAddTask(
    store.projectRepository,
    store.labelRepository,
    createTask,
    new CreateLabel(store.labelRepository, log, directTx),
    new FakeClock(NOW),
    directTx,
  );
  const options = new GetQuickAddOptions(
    store.projectRepository,
    store.labelRepository,
  );
  return { store, ctx, catalog, procure, inventory, bug, quickAdd, options };
}

describe("QuickAddTask", () => {
  it("mengenali alias, prioritas, label, dan tenggat lalu mencatat satu log tugas", async () => {
    const { store, ctx, catalog, bug, quickAdd } = setup();

    const result = await quickAdd.execute(ctx, {
      text: "bsc fix pdf spec size !p1 #bug @besok",
    });

    expect(result).toMatchObject({
      projectName: "Boss Catalog",
      projectSlug: "boss-catalog",
      createdLabels: [],
      skippedLabels: [],
      task: { title: "fix pdf spec size", projectId: catalog.id },
    });
    expect(store.tasks[0]).toMatchObject({
      title: "fix pdf spec size",
      priority: 1,
      dueDate: "2026-12-04",
      assigneeId: "user-1",
    });
    expect(store.taskLabels).toEqual([
      { taskId: result.task.id, labelId: bug.id },
    ]);
    expect(store.activityLogs).toHaveLength(1);
    expect(store.activityLogs[0]).toMatchObject({
      entityType: "task",
      action: "created",
      changes: { labels: { before: null, after: ["Bug"] } },
    });
  });

  it("kode client dengan beberapa project meminta pilihan, lalu memakai project yang dipilih", async () => {
    const { store, ctx, inventory, quickAdd } = setup();

    const error = await quickAdd
      .execute(ctx, { text: "srf rapat mingguan" })
      .catch((e: unknown) => e);
    expect(error).toBeInstanceOf(QuickAddProjectRequiredError);
    expect((error as QuickAddProjectRequiredError).candidates).toBe(2);
    expect(store.tasks).toHaveLength(0);

    const result = await quickAdd.execute(ctx, {
      text: "srf rapat mingguan",
      projectId: inventory.id,
    });
    expect(result.task).toMatchObject({
      title: "rapat mingguan",
      projectId: inventory.id,
    });
  });

  it("teks tanpa sintaks butuh project pilihan dan seluruh teks menjadi judul", async () => {
    const { ctx, procure, quickAdd } = setup();

    await expect(
      quickAdd.execute(ctx, { text: "Perbaiki tombol simpan" }),
    ).rejects.toThrow(QuickAddProjectRequiredError);

    const result = await quickAdd.execute(ctx, {
      text: "Perbaiki tombol simpan",
      projectId: procure.id,
    });
    expect(result.task.title).toBe("Perbaiki tombol simpan");
  });

  it("memilih project lain dari yang dikenali mengembalikan kata di depan ke judul", async () => {
    const { ctx, procure, quickAdd } = setup();
    const result = await quickAdd.execute(ctx, {
      text: "bsc fix pdf",
      projectId: procure.id,
    });
    expect(result.task).toMatchObject({
      title: "bsc fix pdf",
      projectId: procure.id,
    });
  });

  it("Owner: label yang belum ada dibuat dan dicatat", async () => {
    const { store, ctx, quickAdd } = setup("Owner");
    const result = await quickAdd.execute(ctx, {
      text: "bsc deploy #Deploy #bug",
    });

    expect(result.createdLabels).toEqual(["Deploy"]);
    expect(store.labels.map((l) => l.name).sort()).toEqual(["Bug", "Deploy"]);
    expect(store.taskLabels).toHaveLength(2);
    expect(store.activityLogs.map((l) => l.summary)).toEqual([
      'User user-1 membuat label "Deploy"',
      'User user-1 membuat tugas "deploy"',
    ]);
  });

  it("Member: label yang belum ada dilewati, tugas tetap dibuat", async () => {
    const { store, ctx, quickAdd } = setup("Member");
    const result = await quickAdd.execute(ctx, {
      text: "bsc deploy #deploy #bug",
    });

    expect(result.skippedLabels).toEqual(["deploy"]);
    expect(store.labels).toHaveLength(1);
    expect(store.taskLabels).toHaveLength(1);
    expect(store.tasks).toHaveLength(1);
  });

  it("project arsip tidak bisa dituju", async () => {
    const { store, ctx, catalog, quickAdd } = setup();
    store.projects.find((p) => p.id === catalog.id)!.status = "archived";

    await expect(
      quickAdd.execute(ctx, { text: "bsc fix pdf" }),
    ).rejects.toThrow(QuickAddProjectRequiredError);
    await expect(
      quickAdd.execute(ctx, { text: "fix pdf", projectId: catalog.id }),
    ).rejects.toThrow(NotFoundError);
  });

  it("judul kosong (hanya sintaks) ditolak", async () => {
    const { ctx, procure, quickAdd, store } = setup();
    await expect(
      quickAdd.execute(ctx, { text: "!p1 #bug", projectId: procure.id }),
    ).rejects.toThrow("Judul tugas wajib diisi.");
    expect(store.tasks).toHaveLength(0);
  });

  it("tanpa task.create ditolak", async () => {
    const { store, ctx, quickAdd } = setup("Member");
    const role = store.roles.find(
      (r) => r.workspaceId === ctx.workspaceId && r.name === "Member",
    )!;
    role.permissions = ["project.view_all"];
    const viewer = store.contextOf(
      store.members.find((m) => m.userId === "user-1")!,
    );
    await expect(
      quickAdd.execute(viewer, { text: "bsc fix pdf" }),
    ).rejects.toThrow(ForbiddenError);
  });
});

describe("GetQuickAddOptions", () => {
  it("project aktif beserta alias dan kode client, label, dan izin membuat label", async () => {
    const { store, ctx, catalog, options } = setup("Member");
    store.addProject(ctx.workspaceId, {
      clientId: catalog.clientId,
      name: "Lama",
      status: "archived",
    });

    const result = await options.execute(ctx);

    expect(result.canCreate).toBe(true);
    expect(result.canCreateLabels).toBe(false);
    expect(result.labels.map((l) => l.name)).toEqual(["Bug"]);
    expect(result.projects.map((p) => p.name)).toEqual([
      "Boss Catalog",
      "Inventory",
      "Procure-sign",
    ]);
    expect(result.projects[0]).toMatchObject({
      clientCode: "BOSS",
      aliases: ["bsc"],
    });
  });

  it("tanpa task.create tidak mengirim data", async () => {
    const { store, ctx, options } = setup("Member");
    store.roles.find(
      (r) => r.workspaceId === ctx.workspaceId && r.name === "Member",
    )!.permissions = ["project.view_all"];
    const viewer = store.contextOf(
      store.members.find((m) => m.userId === "user-1")!,
    );

    expect(await options.execute(viewer)).toEqual({
      canCreate: false,
      projects: [],
      labels: [],
      canCreateLabels: false,
    });
  });
});
