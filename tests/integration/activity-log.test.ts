// @vitest-environment node
import { and, eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type {
  RequestContext,
  UserContext,
} from "@/application/context/request-context";
import type { ActivityLogger } from "@/application/ports/activity-logger";
import { CreateClient } from "@/application/use-cases/client/create-client";
import { SetUpFirstProject } from "@/application/use-cases/onboarding/set-up-first-project";
import { CreateProject } from "@/application/use-cases/project/create-project";
import { CreateTask } from "@/application/use-cases/task/create-task";
import { CreateWorkspace } from "@/application/use-cases/workspace/create-workspace";
import { RenameWorkspace } from "@/application/use-cases/workspace/rename-workspace";
import { ResolveRequestContext } from "@/application/use-cases/workspace/resolve-request-context";
import type { TaskRepository } from "@/domain/repositories/task-repository";
import { DrizzleActivityLogRepository } from "@/infrastructure/activity/drizzle-activity-log-repository";
import { DrizzleActivityLogger } from "@/infrastructure/activity/drizzle-activity-logger";
import { logSessionActivity } from "@/infrastructure/activity/session-activity";
import { createDatabase } from "@/infrastructure/db/client";
import {
  DrizzleTransactionRunner,
  executor,
} from "@/infrastructure/db/drizzle-transaction-runner";
import * as schema from "@/infrastructure/db/schema";
import { DrizzleClientRepository } from "@/infrastructure/repositories/drizzle-client-repository";
import { DrizzleMemberRepository } from "@/infrastructure/repositories/drizzle-member-repository";
import { DrizzleLabelRepository } from "@/infrastructure/repositories/drizzle-label-repository";
import { DrizzleProjectRepository } from "@/infrastructure/repositories/drizzle-project-repository";
import { DrizzleRoleRepository } from "@/infrastructure/repositories/drizzle-role-repository";
import { DrizzleTaskRepository } from "@/infrastructure/repositories/drizzle-task-repository";
import { DrizzleUserPreferenceRepository } from "@/infrastructure/repositories/drizzle-user-preference-repository";
import { DrizzleWorkspaceRepository } from "@/infrastructure/repositories/drizzle-workspace-repository";

// Butuh database dev yang sudah dimigrasi. Untuk membuktikan log ikut batal bersama
// mutasinya, use case harus berjalan di transaksinya sendiri (bukan transaksi test), jadi
// user dan workspace test benar-benar disimpan lalu dihapus di afterAll (isi workspace,
// termasuk activity_log, ikut terhapus lewat cascade).
const url = process.env.DATABASE_URL ?? "";

class Boom extends Error {}

describe.skipIf(!url)("log aktivitas (integrasi)", () => {
  const database = createDatabase(url || "postgres://skipped");
  const { db } = database;
  const tx = new DrizzleTransactionRunner(db);
  const activity = new DrizzleActivityLogger(db);
  const logs = new DrizzleActivityLogRepository(db);
  const members = new DrizzleMemberRepository(db);
  const preferences = new DrizzleUserPreferenceRepository(db);
  const workspaces = new DrizzleWorkspaceRepository(db);
  const clients = new DrizzleClientRepository(db);
  const projects = new DrizzleProjectRepository(db);

  const userId = `test-${crypto.randomUUID()}`;
  const user: UserContext = {
    user: { id: userId, name: "Tes Log", email: `${userId}@test.local` },
    session: { id: "session", expiresAt: new Date() },
  };
  let ctx: RequestContext;

  const logsOf = (workspaceId: string) =>
    logs.list(workspaceId, {}, { limit: 100, offset: 0 });

  beforeAll(async () => {
    await db.insert(schema.user).values({
      id: userId,
      name: user.user.name,
      email: user.user.email,
    });
    await db.insert(schema.userPreference).values({ userId });
    await new CreateWorkspace(
      workspaces,
      new DrizzleRoleRepository(db),
      members,
      preferences,
      activity,
      tx,
    ).execute(user, { name: "Studio Log" });
    ctx = (await new ResolveRequestContext(members, preferences).execute(
      user,
    ))!;
  }, 30_000);

  afterAll(async () => {
    await db
      .delete(schema.workspace)
      .where(eq(schema.workspace.ownerId, userId));
    await db.delete(schema.user).where(eq(schema.user.id, userId));
    await database.close();
  });

  it("membuat workspace tercatat dengan pelaku dan kalimat ringkasan", async () => {
    const [created] = await logsOf(ctx.workspaceId);
    expect(created).toMatchObject({
      actorId: userId,
      actorName: "Tes Log",
      entityType: "workspace",
      entityId: ctx.workspaceId,
      action: "created",
      summary: 'Tes Log membuat workspace "Studio Log"',
    });
  });

  it("mutasi gagal → log yang sudah ditulis ikut batal", async () => {
    const client = await new CreateClient(clients, activity, tx).execute(ctx, {
      name: "Klien Log",
    });
    const before = await logsOf(ctx.workspaceId);

    // Project + lognya ditulis lebih dulu, lalu membuat tugas gagal di transaksi yang sama.
    const failingTasks: TaskRepository = Object.assign(
      new DrizzleTaskRepository(db),
      {
        create: async () => {
          throw new Boom();
        },
      },
    );
    const setUp = new SetUpFirstProject(
      new CreateProject(clients, projects, activity, tx),
      new CreateTask(
        projects,
        failingTasks,
        new DrizzleLabelRepository(db),
        activity,
        tx,
      ),
      tx,
    );

    await expect(
      setUp.execute(ctx, {
        clientId: client.id,
        projectName: "Project Gagal",
        taskTitle: "Tugas gagal",
      }),
    ).rejects.toBeInstanceOf(Boom);

    expect(await logsOf(ctx.workspaceId)).toEqual(before);
    expect(
      await db
        .select({ id: schema.project.id })
        .from(schema.project)
        .where(eq(schema.project.workspaceId, ctx.workspaceId)),
    ).toEqual([]);
  }, 30_000);

  it("log gagal ditulis → perubahan data ikut batal", async () => {
    const failingLogger: ActivityLogger = {
      log: async (actor, entry) => {
        await activity.log(actor, entry);
        throw new Boom();
      },
    };

    await expect(
      new RenameWorkspace(workspaces, failingLogger, tx).execute(ctx, {
        name: "Nama Tidak Tersimpan",
      }),
    ).rejects.toBeInstanceOf(Boom);

    expect((await workspaces.findById(ctx.workspaceId))?.name).toBe(
      "Studio Log",
    );
    const updated = await db
      .select({ id: schema.activityLog.id })
      .from(schema.activityLog)
      .where(
        and(
          eq(schema.activityLog.workspaceId, ctx.workspaceId),
          eq(schema.activityLog.action, "updated"),
        ),
      );
    expect(updated).toEqual([]);
  }, 30_000);

  it("filter dan daftar anggota", async () => {
    await new RenameWorkspace(workspaces, activity, tx).execute(ctx, {
      name: "Studio Log Baru",
    });

    const renamed = await logs.list(
      ctx.workspaceId,
      { entityType: "workspace", action: "updated", actorId: userId },
      { limit: 10, offset: 0 },
    );
    expect(renamed).toHaveLength(1);
    expect(renamed[0]?.changes).toEqual({
      name: { before: "Studio Log", after: "Studio Log Baru" },
    });

    const future = new Date(Date.now() + 60_000);
    expect(
      await logs.list(
        ctx.workspaceId,
        { from: future },
        { limit: 10, offset: 0 },
      ),
    ).toEqual([]);
    expect(
      await logs.list(
        crypto.randomUUID(),
        { actorId: userId },
        { limit: 10, offset: 0 },
      ),
    ).toEqual([]);

    expect(await members.listUsers(ctx.workspaceId)).toEqual([
      { userId, name: "Tes Log" },
    ]);
  }, 30_000);

  it("masuk dan keluar dicatat di workspace aktif beserta IP dan user agent", async () => {
    await logSessionActivity(
      db,
      { userId, ipAddress: "203.0.113.5", userAgent: "Vitest" },
      "logged_in",
    );
    await logSessionActivity(db, { userId }, "logged_out");

    const rows = await db
      .select({
        action: schema.activityLog.action,
        summary: schema.activityLog.summary,
        metadata: schema.activityLog.metadata,
      })
      .from(schema.activityLog)
      .where(
        and(
          eq(schema.activityLog.workspaceId, ctx.workspaceId),
          eq(schema.activityLog.entityType, "user"),
        ),
      );
    expect(rows).toEqual(
      expect.arrayContaining([
        {
          action: "logged_in",
          summary: "Tes Log masuk",
          metadata: { ip: "203.0.113.5", userAgent: "Vitest" },
        },
        { action: "logged_out", summary: "Tes Log keluar", metadata: null },
      ]),
    );
  }, 30_000);

  it("user tanpa workspace tidak dicatat saat masuk", async () => {
    const loner = `test-${crypto.randomUUID()}`;
    class Rollback extends Error {}
    await expect(
      tx.run(async () => {
        await executor(db)
          .insert(schema.user)
          .values({ id: loner, name: "Baru", email: `${loner}@test.local` });
        await logSessionActivity(db, { userId: loner }, "logged_in");
        const rows = await executor(db)
          .select({ id: schema.activityLog.id })
          .from(schema.activityLog)
          .where(eq(schema.activityLog.actorId, loner));
        expect(rows).toEqual([]);
        throw new Rollback();
      }),
    ).rejects.toBeInstanceOf(Rollback);
  });
});
