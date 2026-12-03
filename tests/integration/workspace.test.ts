// @vitest-environment node
import { eq } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";
import { CreateClient } from "@/application/use-cases/client/create-client";
import { SetUpFirstProject } from "@/application/use-cases/onboarding/set-up-first-project";
import { CreateProject } from "@/application/use-cases/project/create-project";
import { CreateTask } from "@/application/use-cases/task/create-task";
import { CreateWorkspace } from "@/application/use-cases/workspace/create-workspace";
import { RenameWorkspace } from "@/application/use-cases/workspace/rename-workspace";
import { ResolveRequestContext } from "@/application/use-cases/workspace/resolve-request-context";
import type { UserContext } from "@/application/context/request-context";
import { PERMISSIONS } from "@/domain/value-objects/permission";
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

// Butuh database dev yang sudah dimigrasi. Use case berjalan di dalam transaksi test
// (TransactionRunner bersarang ikut transaksi luar), lalu semuanya dibatalkan. Banyak query
// berurutan ke database remote, jadi batas waktu test dinaikkan.
const url = process.env.DATABASE_URL ?? "";

class Rollback extends Error {}

describe.skipIf(!url)("workspace & onboarding (integrasi)", () => {
  const database = createDatabase(url || "postgres://skipped");
  const { db } = database;
  const tx = new DrizzleTransactionRunner(db);
  const preferences = new DrizzleUserPreferenceRepository(db);
  const members = new DrizzleMemberRepository(db);
  const workspaces = new DrizzleWorkspaceRepository(db);
  const clients = new DrizzleClientRepository(db);
  const projects = new DrizzleProjectRepository(db);
  const activity = new DrizzleActivityLogger(db);
  const createWorkspace = new CreateWorkspace(
    workspaces,
    new DrizzleRoleRepository(db),
    members,
    preferences,
    activity,
    tx,
  );
  const resolve = new ResolveRequestContext(members, preferences);
  const createProject = new CreateProject(clients, projects, activity, tx);
  const createTask = new CreateTask(
    projects,
    new DrizzleTaskRepository(db),
    new DrizzleLabelRepository(db),
    activity,
    tx,
  );

  afterAll(() => database.close());

  async function withUser(work: (ctx: UserContext) => Promise<void>) {
    const userId = `test-${crypto.randomUUID()}`;
    await expect(
      tx.run(async () => {
        await executor(db)
          .insert(schema.user)
          .values({ id: userId, name: "Test", email: `${userId}@test.local` });
        await executor(db).insert(schema.userPreference).values({ userId });
        await work({
          user: { id: userId, name: "Test", email: `${userId}@test.local` },
          session: { id: "session", expiresAt: new Date() },
        });
        throw new Rollback();
      }),
    ).rejects.toBeInstanceOf(Rollback);
  }

  it("user baru belum punya workspace", async () => {
    await withUser(async (user) => {
      expect(await resolve.execute(user)).toBeNull();
    });
  });

  it("onboarding lengkap: workspace → client → project & tugas", async () => {
    await withUser(async (user) => {
      const workspace = await createWorkspace.execute(user, {
        name: "Studio Integrasi",
      });
      expect(workspace.slug).toMatch(/^studio-integrasi(-\d+)?$/);

      const ctx = await resolve.execute(user);
      expect(ctx).toMatchObject({
        workspaceId: workspace.id,
        workspaceName: "Studio Integrasi",
        permissions: [...PERMISSIONS],
      });
      expect(await preferences.findDefaultWorkspaceId(user.user.id)).toBe(
        workspace.id,
      );

      const roles = await executor(db)
        .select({ name: schema.role.name, isSystem: schema.role.isSystem })
        .from(schema.role)
        .where(eq(schema.role.workspaceId, workspace.id));
      expect(roles.map((role) => role.name).sort()).toEqual([
        "Admin",
        "Member",
        "Owner",
      ]);

      const client = await new CreateClient(clients, activity, tx).execute(
        ctx!,
        {
          name: "PT Nusantara Digital",
        },
      );
      expect(client.code).toBe("NUSA");

      const { project, task } = await new SetUpFirstProject(
        createProject,
        createTask,
        tx,
      ).execute(ctx!, {
        clientId: client.id,
        projectName: "Website",
        taskTitle: "Kumpulkan materi",
      });

      const [savedTask] = await executor(db)
        .select()
        .from(schema.task)
        .where(eq(schema.task.id, task!.id));
      expect(savedTask).toMatchObject({
        workspaceId: workspace.id,
        projectId: project.id,
        status: "todo",
        priority: 2,
        position: 1,
        assigneeId: user.user.id,
        createdBy: user.user.id,
      });

      await new RenameWorkspace(workspaces, activity, tx).execute(ctx!, {
        name: "Studio Baru",
      });
      expect((await workspaces.findById(workspace.id))?.name).toBe(
        "Studio Baru",
      );

      const logs = await executor(db)
        .select({
          entityType: schema.activityLog.entityType,
          action: schema.activityLog.action,
          actorId: schema.activityLog.actorId,
        })
        .from(schema.activityLog)
        .where(eq(schema.activityLog.workspaceId, workspace.id));
      expect(logs).toHaveLength(5);
      expect(new Set(logs.map((log) => log.actorId))).toEqual(
        new Set([user.user.id]),
      );
      expect(
        logs.map((log) => `${log.entityType}.${log.action}`).sort(),
      ).toEqual([
        "client.created",
        "project.created",
        "task.created",
        "workspace.created",
        "workspace.updated",
      ]);
    });
  }, 30_000);

  it("client dan project milik workspace lain tidak terlihat", async () => {
    await withUser(async (user) => {
      await createWorkspace.execute(user, { name: "Studio A" });
      const ctx = (await resolve.execute(user))!;
      const client = await new CreateClient(clients, activity, tx).execute(
        ctx,
        {
          name: "Klien A",
        },
      );

      const otherWorkspace = crypto.randomUUID();
      expect(await clients.findById(otherWorkspace, client.id)).toBeNull();
      expect(await clients.findById(ctx.workspaceId, client.id)).toMatchObject({
        id: client.id,
      });
      expect(await clients.isCodeTaken(otherWorkspace, client.code)).toBe(
        false,
      );
    });
  }, 30_000);
});
