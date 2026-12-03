// @vitest-environment node
import { and, eq } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";
import type { RequestContext } from "@/application/context/request-context";
import { systemClock } from "@/application/ports/clock";
import { CreateClient } from "@/application/use-cases/client/create-client";
import { CreateLabel } from "@/application/use-cases/label/create-label";
import { DeleteLabel } from "@/application/use-cases/label/delete-label";
import { CreateProject } from "@/application/use-cases/project/create-project";
import { AddChecklistItem } from "@/application/use-cases/task/add-checklist-item";
import { ChangeTaskStatus } from "@/application/use-cases/task/change-task-status";
import { CreateTask } from "@/application/use-cases/task/create-task";
import { DeleteTask } from "@/application/use-cases/task/delete-task";
import { GetTask } from "@/application/use-cases/task/get-task";
import { ListProjectTasks } from "@/application/use-cases/task/list-project-tasks";
import { MoveChecklistItem } from "@/application/use-cases/task/move-checklist-item";
import { QuickAddTask } from "@/application/use-cases/task/quick-add-task";
import { RestoreTask } from "@/application/use-cases/task/restore-task";
import { UndoTaskStatusChange } from "@/application/use-cases/task/undo-task-status-change";
import { UpdateChecklistItem } from "@/application/use-cases/task/update-checklist-item";
import { UpdateTask } from "@/application/use-cases/task/update-task";
import { CreateWorkspace } from "@/application/use-cases/workspace/create-workspace";
import { ResolveRequestContext } from "@/application/use-cases/workspace/resolve-request-context";
import { ConflictError, NotFoundError } from "@/domain/errors/domain-error";
import { DrizzleActivityLogRepository } from "@/infrastructure/activity/drizzle-activity-log-repository";
import { DrizzleActivityLogger } from "@/infrastructure/activity/drizzle-activity-logger";
import { createDatabase } from "@/infrastructure/db/client";
import {
  DrizzleTransactionRunner,
  executor,
} from "@/infrastructure/db/drizzle-transaction-runner";
import * as schema from "@/infrastructure/db/schema";
import { DrizzleClientRepository } from "@/infrastructure/repositories/drizzle-client-repository";
import { DrizzleLabelRepository } from "@/infrastructure/repositories/drizzle-label-repository";
import { DrizzleMemberRepository } from "@/infrastructure/repositories/drizzle-member-repository";
import { DrizzleProjectRepository } from "@/infrastructure/repositories/drizzle-project-repository";
import { DrizzleRoleRepository } from "@/infrastructure/repositories/drizzle-role-repository";
import { DrizzleTaskRepository } from "@/infrastructure/repositories/drizzle-task-repository";
import { DrizzleUserPreferenceRepository } from "@/infrastructure/repositories/drizzle-user-preference-repository";
import { DrizzleWorkspaceRepository } from "@/infrastructure/repositories/drizzle-workspace-repository";

// Butuh database dev yang sudah dimigrasi. Semua berjalan di dalam transaksi test yang
// selalu dibatalkan, jadi tidak meninggalkan data.
const url = process.env.DATABASE_URL ?? "";

class Rollback extends Error {}

describe.skipIf(!url)("task & label (integrasi)", { timeout: 60_000 }, () => {
  const database = createDatabase(url || "postgres://skipped");
  const { db } = database;
  const tx = new DrizzleTransactionRunner(db);
  const preferences = new DrizzleUserPreferenceRepository(db);
  const members = new DrizzleMemberRepository(db);
  const clients = new DrizzleClientRepository(db);
  const projects = new DrizzleProjectRepository(db);
  const tasks = new DrizzleTaskRepository(db);
  const labels = new DrizzleLabelRepository(db);
  const activity = new DrizzleActivityLogger(db);
  const logs = new DrizzleActivityLogRepository(db);
  const resolve = new ResolveRequestContext(members, preferences);
  const createTask = new CreateTask(projects, tasks, labels, activity, tx);
  const getTask = new GetTask(tasks, labels, members, systemClock);
  const listTasks = new ListProjectTasks(projects, tasks, systemClock);
  const updateTask = new UpdateTask(tasks, labels, members, activity, tx);
  const changeStatus = new ChangeTaskStatus(tasks, activity, tx, systemClock);
  const undoStatus = new UndoTaskStatusChange(tasks, logs, activity, tx);
  const createLabel = new CreateLabel(labels, activity, tx);

  afterAll(() => database.close());

  async function insertUser(name: string) {
    const id = `test-${crypto.randomUUID()}`;
    const user = { id, name, email: `${id}@test.local` };
    await executor(db).insert(schema.user).values(user);
    await executor(db).insert(schema.userPreference).values({ userId: id });
    return { user, session: { id: "session", expiresAt: new Date() } };
  }

  /** Owner + workspace + satu project, di dalam transaksi yang dibatalkan. */
  async function withProject(
    work: (owner: RequestContext, projectId: string) => Promise<void>,
  ) {
    await expect(
      tx.run(async () => {
        const ownerUser = await insertUser("Owner Tugas");
        await new CreateWorkspace(
          new DrizzleWorkspaceRepository(db),
          new DrizzleRoleRepository(db),
          members,
          preferences,
          activity,
          tx,
        ).execute(ownerUser, { name: "Studio Tugas" });
        const owner = (await resolve.execute(ownerUser))!;
        const client = await new CreateClient(clients, activity, tx).execute(
          owner,
          { name: "PT Boss", code: "BOSS" },
        );
        const project = await new CreateProject(
          clients,
          projects,
          activity,
          tx,
        ).execute(owner, { clientId: client.id, name: "Katalog" });
        await work(owner, project.id);
        throw new Rollback();
      }),
    ).rejects.toBeInstanceOf(Rollback);
  }

  it("pindah status mengisi waktu, tercatat, dan bisa diurungkan persis", async () => {
    await withProject(async (owner, projectId) => {
      const { id: taskId } = await createTask.execute(owner, {
        projectId,
        title: "Fix PDF",
        priority: 1,
        dueDate: "2026-12-05",
      });

      await changeStatus.execute(owner, { taskId, status: "in_progress" });
      await changeStatus.execute(owner, { taskId, status: "done" });
      const done = await tasks.findById(owner.workspaceId, taskId, {
        scope: "all",
      });
      expect(done).toMatchObject({
        status: "done",
        priority: 1,
        dueDate: "2026-12-05",
        projectName: "Katalog",
        assigneeName: "Owner Tugas",
      });
      expect(done!.startedAt).toBeInstanceOf(Date);
      expect(done!.completedAt).toBeInstanceOf(Date);

      await undoStatus.execute(owner, { taskId });
      const undone = await tasks.findById(owner.workspaceId, taskId, {
        scope: "all",
      });
      expect(undone).toMatchObject({
        status: "in_progress",
        startedAt: done!.startedAt,
        completedAt: null,
      });

      const statusLogs = await executor(db)
        .select({ summary: schema.activityLog.summary })
        .from(schema.activityLog)
        .where(
          and(
            eq(schema.activityLog.entityId, taskId),
            eq(schema.activityLog.action, "status_changed"),
          ),
        );
      expect(statusLogs).toHaveLength(3);
    });
  });

  it("label, checklist, dan daftar project: jumlah, urutan, dan pemakaian label", async () => {
    await withProject(async (owner, projectId) => {
      const { id: taskId } = await createTask.execute(owner, {
        projectId,
        title: "Fix PDF",
      });
      const bug = await createLabel.execute(owner, { name: "Bug" });
      await expect(
        createLabel.execute(owner, { name: "bug" }),
      ).rejects.toBeInstanceOf(ConflictError);
      await updateTask.execute(owner, {
        taskId,
        title: "Fix PDF",
        priority: 2,
        assigneeId: owner.user.id,
        labelIds: [bug.id],
      });

      const add = new AddChecklistItem(tasks, activity, tx);
      const first = await add.execute(owner, { taskId, title: "Tulis test" });
      const second = await add.execute(owner, { taskId, title: "Deploy" });
      await new UpdateChecklistItem(tasks, activity, tx).execute(owner, {
        taskId,
        itemId: first.id,
        isDone: true,
      });
      await new MoveChecklistItem(tasks, activity, tx).execute(owner, {
        taskId,
        itemId: second.id,
        direction: "up",
      });

      const page = await getTask.execute(owner, { taskId });
      expect(page.task.labels.map((l) => l.name)).toEqual(["Bug"]);
      expect(page.task.checklist.map((i) => [i.title, i.isDone])).toEqual([
        ["Deploy", false],
        ["Tulis test", true],
      ]);
      expect(page.labelOptions.map((l) => l.name)).toEqual(["Bug"]);

      const [item] = await listTasks.execute(owner, { projectId });
      expect(item).toMatchObject({
        title: "Fix PDF",
        checklistTotal: 2,
        checklistDone: 1,
        labels: [{ name: "Bug" }],
      });
      expect(await labels.list(owner.workspaceId)).toMatchObject([
        { name: "Bug", taskCount: 1 },
      ]);

      // Tugas dihapus tidak dihitung; dipulihkan kembali dihitung.
      await new DeleteTask(tasks, activity, tx).execute(owner, { taskId });
      expect(await listTasks.execute(owner, { projectId })).toEqual([]);
      expect(await labels.list(owner.workspaceId)).toMatchObject([
        { taskCount: 0 },
      ]);
      await new RestoreTask(tasks, activity, tx).execute(owner, { taskId });

      // Hapus label melepasnya dari tugas (FK cascade).
      await new DeleteLabel(labels, activity, tx).execute(owner, {
        labelId: bug.id,
      });
      expect(await tasks.listLabels(owner.workspaceId, taskId)).toEqual([]);
    });
  });

  it("tanpa project.view_all tugas hanya terlihat bila user anggota project", async () => {
    await withProject(async (owner, projectId) => {
      const { id: taskId } = await createTask.execute(owner, {
        projectId,
        title: "Rahasia",
      });
      const memberScope = { scope: "member" as const, userId: owner.user.id };

      expect(
        await tasks.findById(owner.workspaceId, taskId, memberScope),
      ).toBeNull();
      await projects.addMember(owner.workspaceId, projectId, owner.user.id);
      expect(
        await tasks.findById(owner.workspaceId, taskId, memberScope),
      ).toMatchObject({ title: "Rahasia" });

      // Workspace lain tidak pernah melihat tugas ini.
      await expect(
        getTask.execute(
          { ...owner, workspaceId: crypto.randomUUID() },
          { taskId },
        ),
      ).rejects.toBeInstanceOf(NotFoundError);
    });
  });

  it("quick add: alias dikenali, label baru dibuat, semuanya tercatat dalam satu transaksi", async () => {
    await withProject(async (owner, projectId) => {
      await projects.replaceAliases(owner.workspaceId, projectId, ["bsc"]);
      const quickAdd = new QuickAddTask(
        projects,
        labels,
        createTask,
        createLabel,
        { now: () => new Date("2026-12-03T03:00:00Z") },
        tx,
      );

      const result = await quickAdd.execute(owner, {
        text: "bsc fix pdf spec size !p1 #bug @besok",
      });

      expect(result).toMatchObject({
        projectSlug: "katalog",
        createdLabels: ["bug"],
        task: { title: "fix pdf spec size", projectId },
      });
      const task = await tasks.findById(owner.workspaceId, result.task.id, {
        scope: "all",
      });
      expect(task).toMatchObject({ priority: 1, dueDate: "2026-12-04" });
      expect(
        (await tasks.listLabels(owner.workspaceId, result.task.id)).map(
          (l) => l.name,
        ),
      ).toEqual(["bug"]);
      expect(await projects.listWorkspaceAliases(owner.workspaceId)).toEqual([
        { projectId, alias: "bsc" },
      ]);
      const created = await executor(db)
        .select({ entityType: schema.activityLog.entityType })
        .from(schema.activityLog)
        .where(
          and(
            eq(schema.activityLog.workspaceId, owner.workspaceId),
            eq(schema.activityLog.action, "created"),
          ),
        );
      expect(created.map((row) => row.entityType)).toEqual(
        expect.arrayContaining(["label", "task"]),
      );
    });
  });
});
