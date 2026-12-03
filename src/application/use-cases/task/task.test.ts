import { describe, expect, it } from "vitest";
import {
  ChecklistFullError,
  ForbiddenError,
  NotFoundError,
  TaskStatusTransitionError,
  UndoUnavailableError,
} from "@/domain/errors/domain-error";
import { CHECKLIST_MAX_ITEMS } from "@/domain/entities/task";
import {
  directTx,
  FakeClock,
  InMemoryStore,
} from "../../testing/in-memory-repositories";
import { AddChecklistItem } from "./add-checklist-item";
import { ChangeTaskStatus } from "./change-task-status";
import { CreateTask } from "./create-task";
import { DeleteChecklistItem } from "./delete-checklist-item";
import { DeleteTask } from "./delete-task";
import { GetTask } from "./get-task";
import { ListProjectTasks } from "./list-project-tasks";
import { MoveChecklistItem } from "./move-checklist-item";
import { RestoreTask } from "./restore-task";
import { UndoTaskStatusChange } from "./undo-task-status-change";
import { UpdateChecklistItem } from "./update-checklist-item";
import { UpdateTask } from "./update-task";

function setup(roleName: "Owner" | "Admin" | "Member" = "Member") {
  const store = new InMemoryStore();
  const clock = new FakeClock(new Date("2026-12-01T03:00:00Z"));
  const ctx = store.addWorkspace("user-1", roleName);
  const client = store.addClient(ctx.workspaceId, {
    code: "BOSS",
    name: "PT Boss",
  });
  const project = store.addProject(ctx.workspaceId, {
    clientId: client.id,
    name: "Katalog",
  });
  const tasks = store.taskRepository;
  const log = store.activityLogger;
  return {
    store,
    clock,
    ctx,
    project,
    create: new CreateTask(
      store.projectRepository,
      tasks,
      store.labelRepository,
      log,
      directTx,
    ),
    get: new GetTask(
      tasks,
      store.labelRepository,
      store.memberRepository,
      clock,
    ),
    list: new ListProjectTasks(store.projectRepository, tasks, clock),
    update: new UpdateTask(
      tasks,
      store.labelRepository,
      store.memberRepository,
      log,
      directTx,
    ),
    changeStatus: new ChangeTaskStatus(tasks, log, directTx, clock),
    undoStatus: new UndoTaskStatusChange(
      tasks,
      store.activityLogRepository,
      log,
      directTx,
    ),
    remove: new DeleteTask(tasks, log, directTx),
    restore: new RestoreTask(tasks, log, directTx),
    addItem: new AddChecklistItem(tasks, log, directTx),
    updateItem: new UpdateChecklistItem(tasks, log, directTx),
    deleteItem: new DeleteChecklistItem(tasks, log, directTx),
    moveItem: new MoveChecklistItem(tasks, log, directTx),
  };
}

const updateInput = (taskId: string, overrides: object = {}) => ({
  taskId,
  title: "Fix PDF",
  description: "",
  priority: "2",
  dueDate: "",
  assigneeId: "user-1",
  ...overrides,
});

describe("CreateTask", () => {
  it("menyimpan prioritas dan tenggat, ditugaskan ke pembuatnya, lalu mencatat log", async () => {
    const { store, ctx, project, create } = setup();

    const task = await create.execute(ctx, {
      projectId: project.id,
      title: "  Fix PDF  ",
      priority: "1",
      dueDate: "2026-12-05",
    });

    expect(store.tasks[0]).toMatchObject({
      id: task.id,
      title: "Fix PDF",
      status: "todo",
      priority: 1,
      dueDate: "2026-12-05",
      assigneeId: "user-1",
      createdBy: "user-1",
    });
    expect(store.activityLogs[0]).toMatchObject({
      action: "created",
      summary: 'User user-1 membuat tugas "Fix PDF"',
      changes: {
        priority: { before: null, after: 1 },
        dueDate: { before: null, after: "2026-12-05" },
      },
    });
  });

  it("menolak tanggal yang tidak ada", async () => {
    const { ctx, project, create } = setup();
    await expect(
      create.execute(ctx, {
        projectId: project.id,
        title: "Fix",
        dueDate: "2026-02-30",
      }),
    ).rejects.toThrow("Tanggal belum benar.");
  });
});

describe("GetTask & ListProjectTasks", () => {
  it("detail berisi status berikutnya, penanda, dan hak akses", async () => {
    const { store, ctx, project, get } = setup();
    const task = store.addTask(ctx.workspaceId, {
      projectId: project.id,
      title: "Fix PDF",
      createdBy: "user-1",
      dueDate: "2026-11-28",
    });

    const page = await get.execute(ctx, { taskId: task.id });

    expect(page.task).toMatchObject({
      title: "Fix PDF",
      projectName: "Katalog",
      nextStatuses: ["in_progress", "blocked", "done", "dropped"],
      indicators: { overdueDays: 3, pendingDays: null },
    });
    expect(page).toMatchObject({ canUpdate: true, canDelete: true });
  });

  it("tugas di project yang tidak terlihat atau id rusak dianggap tidak ada", async () => {
    const { store, ctx, project, get } = setup();
    const task = store.addTask(ctx.workspaceId, {
      projectId: project.id,
      title: "Rahasia",
      createdBy: "user-1",
    });
    const role = store.roles.find(
      (r) => r.workspaceId === ctx.workspaceId && r.name === "Member",
    )!;
    role.permissions = ["task.create", "task.update"];
    const member = store.members.find((m) => m.userId === "user-1")!;

    await expect(
      get.execute(store.contextOf(member), { taskId: task.id }),
    ).rejects.toThrow(NotFoundError);
    await expect(get.execute(ctx, { taskId: "bukan-uuid" })).rejects.toThrow(
      NotFoundError,
    );
  });

  it("daftar project: tugas berjalan di atas, yang ditutup di bawah", async () => {
    const { store, ctx, project, list } = setup();
    for (const [title, status] of [
      ["A", "done"],
      ["B", "todo"],
      ["C", "dropped"],
      ["D", "blocked"],
    ] as const) {
      store.addTask(ctx.workspaceId, {
        projectId: project.id,
        title,
        status,
        createdBy: "user-1",
      });
    }

    const items = await list.execute(ctx, { projectId: project.id });
    expect(items.map((i) => i.title)).toEqual(["B", "D", "A", "C"]);
  });
});

describe("UpdateTask", () => {
  it("hanya field yang berubah dicatat, label disimpan dengan namanya", async () => {
    const { store, ctx, project, update } = setup();
    const task = store.addTask(ctx.workspaceId, {
      projectId: project.id,
      title: "Fix PDF",
      createdBy: "user-1",
    });
    const bug = store.addLabel(ctx.workspaceId, "bug");

    const result = await update.execute(
      ctx,
      updateInput(task.id, { priority: "0", labelIds: [bug.id] }),
    );

    expect(result).toEqual({ title: "Fix PDF", changed: true });
    expect(store.tasks[0]!.priority).toBe(0);
    expect(store.taskLabels).toEqual([{ taskId: task.id, labelId: bug.id }]);
    expect(store.activityLogs[0]!.changes).toEqual({
      priority: { before: 2, after: 0 },
      labels: { before: null, after: ["bug"] },
    });
  });

  it("tanpa perubahan tidak menulis log", async () => {
    const { store, ctx, project, update } = setup();
    const task = store.addTask(ctx.workspaceId, {
      projectId: project.id,
      title: "Fix PDF",
      createdBy: "user-1",
    });
    await expect(update.execute(ctx, updateInput(task.id))).resolves.toEqual({
      title: "Fix PDF",
      changed: false,
    });
    expect(store.activityLogs).toHaveLength(0);
  });

  it("label workspace lain dan penanggung jawab bukan anggota ditolak", async () => {
    const { store, ctx, project, update } = setup();
    const task = store.addTask(ctx.workspaceId, {
      projectId: project.id,
      title: "Fix PDF",
      createdBy: "user-1",
    });
    const other = store.addWorkspace("user-9", "Owner");
    const foreign = store.addLabel(other.workspaceId, "bug");

    await expect(
      update.execute(ctx, updateInput(task.id, { labelIds: [foreign.id] })),
    ).rejects.toThrow(NotFoundError);
    await expect(
      update.execute(ctx, updateInput(task.id, { assigneeId: "user-9" })),
    ).rejects.toThrow(NotFoundError);
    expect(store.activityLogs).toHaveLength(0);
  });
});

describe("ChangeTaskStatus", () => {
  it("setiap perubahan status tercatat status_changed beserta waktunya", async () => {
    const { store, clock, ctx, project, changeStatus } = setup();
    const task = store.addTask(ctx.workspaceId, {
      projectId: project.id,
      title: "Fix PDF",
      createdBy: "user-1",
    });

    await changeStatus.execute(ctx, { taskId: task.id, status: "in_progress" });
    clock.advanceDays(1);
    await changeStatus.execute(ctx, { taskId: task.id, status: "done" });

    expect(store.tasks[0]).toMatchObject({
      status: "done",
      startedAt: new Date("2026-12-01T03:00:00Z"),
      completedAt: new Date("2026-12-02T03:00:00Z"),
    });
    expect(store.activityLogs.map((l) => [l.action, l.summary])).toEqual([
      [
        "status_changed",
        'User user-1 memindahkan "Fix PDF" dari Belum mulai ke Dikerjakan',
      ],
      [
        "status_changed",
        'User user-1 memindahkan "Fix PDF" dari Dikerjakan ke Selesai',
      ],
    ]);
    expect(store.activityLogs[1]!.changes).toEqual({
      status: { before: "in_progress", after: "done" },
      completedAt: { before: null, after: "2026-12-02T03:00:00.000Z" },
    });
  });

  it("status sama tidak dicatat; transisi terlarang dan tanpa task.update ditolak", async () => {
    const { store, ctx, project, changeStatus } = setup();
    const task = store.addTask(ctx.workspaceId, {
      projectId: project.id,
      title: "Fix PDF",
      status: "done",
      createdBy: "user-1",
    });

    await expect(
      changeStatus.execute(ctx, { taskId: task.id, status: "done" }),
    ).resolves.toMatchObject({ changed: false });
    await expect(
      changeStatus.execute(ctx, { taskId: task.id, status: "blocked" }),
    ).rejects.toThrow(TaskStatusTransitionError);

    const role = store.roles.find(
      (r) => r.workspaceId === ctx.workspaceId && r.name === "Member",
    )!;
    role.permissions = ["project.view_all"];
    const viewer = store.contextOf(
      store.members.find((m) => m.userId === "user-1")!,
    );
    await expect(
      changeStatus.execute(viewer, { taskId: task.id, status: "todo" }),
    ).rejects.toThrow(ForbiddenError);
    expect(store.activityLogs).toHaveLength(0);
  });
});

describe("UndoTaskStatusChange", () => {
  it("mengembalikan status dan waktu persis seperti sebelumnya", async () => {
    const { store, ctx, project, changeStatus, undoStatus } = setup();
    const task = store.addTask(ctx.workspaceId, {
      projectId: project.id,
      title: "Fix PDF",
      status: "blocked",
      createdBy: "user-1",
    });

    await changeStatus.execute(ctx, { taskId: task.id, status: "done" });
    // Selesai → Tertahan bukan transisi biasa, tetapi Urungkan boleh.
    await expect(undoStatus.execute(ctx, { taskId: task.id })).resolves.toEqual(
      { title: "Fix PDF", status: "blocked" },
    );

    expect(store.tasks[0]).toMatchObject({
      status: "blocked",
      startedAt: null,
      completedAt: null,
    });
    expect(store.activityLogs.at(-1)!.summary).toBe(
      'User user-1 memindahkan "Fix PDF" dari Selesai ke Tertahan',
    );
  });

  it("ditolak bila belum pernah pindah status atau statusnya sudah berubah lagi", async () => {
    const { store, ctx, project, changeStatus, undoStatus } = setup();
    const task = store.addTask(ctx.workspaceId, {
      projectId: project.id,
      title: "Fix PDF",
      createdBy: "user-1",
    });
    await expect(undoStatus.execute(ctx, { taskId: task.id })).rejects.toThrow(
      UndoUnavailableError,
    );

    await changeStatus.execute(ctx, { taskId: task.id, status: "in_progress" });
    store.tasks[0]!.status = "blocked";
    await expect(undoStatus.execute(ctx, { taskId: task.id })).rejects.toThrow(
      UndoUnavailableError,
    );
  });
});

describe("DeleteTask & RestoreTask (task.delete_any)", () => {
  function withColleague(roleName: "Admin" | "Member") {
    const env = setup("Owner");
    const colleague = env.store.addMember(
      env.ctx.workspaceId,
      "user-2",
      roleName,
    );
    const ownersTask = env.store.addTask(env.ctx.workspaceId, {
      projectId: env.project.id,
      title: "Tugas Owner",
      createdBy: "user-1",
    });
    const ownTask = env.store.addTask(env.ctx.workspaceId, {
      projectId: env.project.id,
      title: "Tugas sendiri",
      createdBy: "user-2",
    });
    return { ...env, colleague, ownersTask, ownTask };
  }

  it("Member boleh menghapus tugas buatannya sendiri lalu memulihkannya", async () => {
    const { store, colleague, ownTask, remove, restore, get } =
      withColleague("Member");

    await remove.execute(colleague, { taskId: ownTask.id });
    await expect(
      get.execute(colleague, { taskId: ownTask.id }),
    ).rejects.toThrow(NotFoundError);
    await restore.execute(colleague, { taskId: ownTask.id });

    expect(store.tasks.find((t) => t.id === ownTask.id)!.deletedAt).toBeNull();
    expect(store.activityLogs.map((l) => l.summary)).toEqual([
      'User user-2 menghapus tugas "Tugas sendiri"',
      'User user-2 memulihkan tugas "Tugas sendiri"',
    ]);
  });

  it("Member tanpa task.delete_any tidak bisa menghapus tugas orang lain", async () => {
    const { store, colleague, ownersTask, remove, get } =
      withColleague("Member");

    const error = await remove
      .execute(colleague, { taskId: ownersTask.id })
      .catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ForbiddenError);
    expect((error as ForbiddenError).permission).toBe("task.delete_any");
    expect(
      store.tasks.find((t) => t.id === ownersTask.id)!.deletedAt,
    ).toBeNull();
    await expect(
      get.execute(colleague, { taskId: ownersTask.id }),
    ).resolves.toMatchObject({ canDelete: false });
  });

  it("Admin (punya task.delete_any) bisa menghapus dan memulihkan tugas orang lain", async () => {
    const { store, colleague, ownersTask, remove, restore } =
      withColleague("Admin");

    await remove.execute(colleague, { taskId: ownersTask.id });
    expect(
      store.tasks.find((t) => t.id === ownersTask.id)!.deletedAt,
    ).toBeInstanceOf(Date);
    await restore.execute(colleague, { taskId: ownersTask.id });
    expect(
      store.tasks.find((t) => t.id === ownersTask.id)!.deletedAt,
    ).toBeNull();
  });

  it("memulihkan tugas orang lain juga butuh task.delete_any", async () => {
    const { store, ctx, colleague, ownersTask, remove, restore } =
      withColleague("Member");
    await remove.execute(ctx, { taskId: ownersTask.id });

    await expect(
      restore.execute(colleague, { taskId: ownersTask.id }),
    ).rejects.toThrow(ForbiddenError);
    expect(
      store.tasks.find((t) => t.id === ownersTask.id)!.deletedAt,
    ).toBeInstanceOf(Date);
  });
});

describe("checklist", () => {
  it("tambah, centang, urutkan, dan hapus tercatat di log tugas", async () => {
    const { store, ctx, project, addItem, updateItem, moveItem, deleteItem } =
      setup();
    const task = store.addTask(ctx.workspaceId, {
      projectId: project.id,
      title: "Fix PDF",
      createdBy: "user-1",
    });
    const taskId = task.id;

    const first = await addItem.execute(ctx, { taskId, title: "Tulis test" });
    const second = await addItem.execute(ctx, { taskId, title: "Deploy" });
    await updateItem.execute(ctx, { taskId, itemId: first.id, isDone: true });
    await expect(
      updateItem.execute(ctx, { taskId, itemId: first.id, isDone: true }),
    ).resolves.toEqual({ changed: false });
    await moveItem.execute(ctx, { taskId, itemId: second.id, direction: "up" });
    await expect(
      moveItem.execute(ctx, { taskId, itemId: second.id, direction: "up" }),
    ).resolves.toEqual({ changed: false });
    await deleteItem.execute(ctx, { taskId, itemId: first.id });

    expect(
      (await store.taskRepository.listChecklist(ctx.workspaceId, taskId)).map(
        (i) => i.title,
      ),
    ).toEqual(["Deploy"]);
    expect(store.activityLogs.map((l) => l.summary)).toEqual([
      'User user-1 menambahkan "Tulis test" ke checklist tugas "Fix PDF"',
      'User user-1 menambahkan "Deploy" ke checklist tugas "Fix PDF"',
      'User user-1 mencentang "Tulis test" di checklist tugas "Fix PDF"',
      'User user-1 mengubah urutan checklist tugas "Fix PDF"',
      'User user-1 menghapus "Tulis test" dari checklist tugas "Fix PDF"',
    ]);
    expect(store.activityLogs[3]!.changes).toEqual({
      checklistOrder: {
        before: ["Tulis test", "Deploy"],
        after: ["Deploy", "Tulis test"],
      },
    });
  });

  it("poin dari tugas lain dianggap tidak ada; checklist penuh ditolak", async () => {
    const { store, ctx, project, addItem, updateItem } = setup();
    const [a, b] = ["A", "B"].map((title) =>
      store.addTask(ctx.workspaceId, {
        projectId: project.id,
        title,
        createdBy: "user-1",
      }),
    );
    const item = await addItem.execute(ctx, { taskId: a!.id, title: "Poin" });

    await expect(
      updateItem.execute(ctx, { taskId: b!.id, itemId: item.id, isDone: true }),
    ).rejects.toThrow(NotFoundError);

    for (let i = 1; i < CHECKLIST_MAX_ITEMS; i++) {
      await addItem.execute(ctx, { taskId: a!.id, title: `Poin ${i}` });
    }
    await expect(
      addItem.execute(ctx, { taskId: a!.id, title: "Kebanyakan" }),
    ).rejects.toThrow(ChecklistFullError);
  });
});
