// @vitest-environment node
import { and, eq } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";
import type { RequestContext } from "@/application/context/request-context";
import { CreateClient } from "@/application/use-cases/client/create-client";
import { DeleteClient } from "@/application/use-cases/client/delete-client";
import { AddProjectMember } from "@/application/use-cases/project/add-project-member";
import { CreateProject } from "@/application/use-cases/project/create-project";
import { DeleteProject } from "@/application/use-cases/project/delete-project";
import { GetProject } from "@/application/use-cases/project/get-project";
import { ListProjects } from "@/application/use-cases/project/list-projects";
import { RemoveProjectMember } from "@/application/use-cases/project/remove-project-member";
import { RestoreProject } from "@/application/use-cases/project/restore-project";
import { SetProjectStatus } from "@/application/use-cases/project/set-project-status";
import { UpdateProject } from "@/application/use-cases/project/update-project";
import { CreateWorkspace } from "@/application/use-cases/workspace/create-workspace";
import { ResolveRequestContext } from "@/application/use-cases/workspace/resolve-request-context";
import {
  ConflictError,
  NotFoundError,
  ProjectAliasTakenError,
} from "@/domain/errors/domain-error";
import { DrizzleActivityLogger } from "@/infrastructure/activity/drizzle-activity-logger";
import { createDatabase } from "@/infrastructure/db/client";
import {
  DrizzleTransactionRunner,
  executor,
} from "@/infrastructure/db/drizzle-transaction-runner";
import * as schema from "@/infrastructure/db/schema";
import { DrizzleClientRepository } from "@/infrastructure/repositories/drizzle-client-repository";
import { DrizzleMemberRepository } from "@/infrastructure/repositories/drizzle-member-repository";
import { DrizzleProjectRepository } from "@/infrastructure/repositories/drizzle-project-repository";
import { DrizzleRoleRepository } from "@/infrastructure/repositories/drizzle-role-repository";
import { DrizzleUserPreferenceRepository } from "@/infrastructure/repositories/drizzle-user-preference-repository";
import { DrizzleWorkspaceRepository } from "@/infrastructure/repositories/drizzle-workspace-repository";

// Butuh database dev yang sudah dimigrasi. Semua berjalan di dalam transaksi test yang
// selalu dibatalkan, jadi tidak meninggalkan data.
const url = process.env.DATABASE_URL ?? "";

class Rollback extends Error {}

describe.skipIf(!url)("project (integrasi)", { timeout: 60_000 }, () => {
  const database = createDatabase(url || "postgres://skipped");
  const { db } = database;
  const tx = new DrizzleTransactionRunner(db);
  const preferences = new DrizzleUserPreferenceRepository(db);
  const members = new DrizzleMemberRepository(db);
  const clients = new DrizzleClientRepository(db);
  const projects = new DrizzleProjectRepository(db);
  const activity = new DrizzleActivityLogger(db);
  const resolve = new ResolveRequestContext(members, preferences);
  const createProject = new CreateProject(clients, projects, activity, tx);
  const updateProject = new UpdateProject(clients, projects, activity, tx);
  const listProjects = new ListProjects(projects, clients);
  const getProject = new GetProject(projects, clients, members);

  afterAll(() => database.close());

  async function insertUser(name: string) {
    const id = `test-${crypto.randomUUID()}`;
    const user = { id, name, email: `${id}@test.local` };
    await executor(db).insert(schema.user).values(user);
    await executor(db).insert(schema.userPreference).values({ userId: id });
    return { user, session: { id: "session", expiresAt: new Date() } };
  }

  /** Owner + workspace + satu client, di dalam transaksi yang dibatalkan. */
  async function withOwner(
    work: (owner: RequestContext, clientId: string) => Promise<void>,
  ) {
    await expect(
      tx.run(async () => {
        const ownerUser = await insertUser("Owner Project");
        await new CreateWorkspace(
          new DrizzleWorkspaceRepository(db),
          new DrizzleRoleRepository(db),
          members,
          preferences,
          activity,
          tx,
        ).execute(ownerUser, { name: "Studio Project" });
        const owner = (await resolve.execute(ownerUser))!;
        const client = await new CreateClient(clients, activity, tx).execute(
          owner,
          { name: "PT Boss", code: "BOSS" },
        );
        await work(owner, client.id);
        throw new Rollback();
      }),
    ).rejects.toBeInstanceOf(Rollback);
  }

  it("alias disimpan huruf kecil dan unik per workspace tanpa beda huruf besar/kecil", async () => {
    await withOwner(async (owner, clientId) => {
      const catalog = await createProject.execute(owner, {
        clientId,
        name: "BOSS - catalog",
        aliases: "Boos, BOSS, Boss-Category",
        repoUrl: "github.com/boss/catalog",
      });
      expect(await projects.listAliases(owner.workspaceId, catalog.id)).toEqual(
        ["boos", "boss", "boss-category"],
      );

      const error = await createProject
        .execute(owner, { clientId, name: "Lain", aliases: "BOOS" })
        .catch((e: unknown) => e);
      expect(error).toBeInstanceOf(ProjectAliasTakenError);
      expect(error).toMatchObject({ alias: "boos" });

      // Ganti alias sendiri boleh, termasuk mempertahankan yang lama.
      const { project } = await updateProject.execute(owner, {
        projectId: catalog.id,
        clientId,
        name: "BOSS - catalog",
        slug: catalog.slug,
        aliases: "BOSS, katalog",
        repoUrl: "github.com/boss/catalog",
      });
      expect(project.aliases).toEqual(["boss", "katalog"]);
      expect(project.repoUrl).toBe("https://github.com/boss/catalog");
      // "boos" sudah dilepas, jadi project lain boleh memakainya.
      await expect(
        createProject.execute(owner, {
          clientId,
          name: "Boos",
          aliases: "boos",
        }),
      ).resolves.toMatchObject({ slug: "boos" });
      await expect(
        updateProject.execute(owner, {
          projectId: catalog.id,
          clientId,
          name: "BOSS - catalog",
          slug: "boos",
          aliases: "boss",
        }),
      ).rejects.toBeInstanceOf(ConflictError);

      const rows = await executor(db)
        .select({ alias: schema.projectAlias.alias })
        .from(schema.projectAlias)
        .where(eq(schema.projectAlias.workspaceId, owner.workspaceId))
        .orderBy(schema.projectAlias.alias);
      expect(rows.map((r) => r.alias)).toEqual(["boos", "boss", "katalog"]);
    });
  });

  it("cari lewat alias, saring arsip, hapus lalu pulihkan", async () => {
    await withOwner(async (owner, clientId) => {
      const deps = [projects, activity, tx] as const;
      const website = await createProject.execute(owner, {
        clientId,
        name: "Website Toko",
        aliases: "wt_lama",
      });
      const kasir = await createProject.execute(owner, {
        clientId,
        name: "Aplikasi Kasir",
      });
      const names = async (input: { search?: string; status?: string }) =>
        (await listProjects.execute(owner, input)).projects.map((p) => p.name);

      expect(await names({ search: "WT_LAMA" })).toEqual(["Website Toko"]);
      // "%" dicari apa adanya, bukan sebagai pola.
      expect(await names({ search: "%" })).toEqual([]);
      expect(await names({ search: "kasir" })).toEqual(["Aplikasi Kasir"]);

      await new SetProjectStatus(...deps).execute(owner, {
        projectId: kasir.id,
        status: "archived",
      });
      expect(await names({})).toEqual(["Website Toko"]);
      expect(await names({ status: "archived" })).toEqual(["Aplikasi Kasir"]);
      expect(await names({ status: "all" })).toEqual([
        "Aplikasi Kasir",
        "Website Toko",
      ]);

      // Client masih punya project aktif → tidak bisa dihapus; setelah project dihapus bisa.
      await new DeleteProject(...deps).execute(owner, {
        projectId: website.id,
      });
      await expect(
        getProject.execute(owner, { slug: website.slug }),
      ).rejects.toBeInstanceOf(NotFoundError);
      await expect(
        new DeleteClient(clients, activity, tx).execute(owner, { clientId }),
      ).resolves.toBeUndefined();
      await new RestoreProject(...deps).execute(owner, {
        projectId: website.id,
      });

      const page = await getProject.execute(owner, { slug: website.slug });
      expect(page.project.aliases).toEqual(["wt_lama"]);
      expect(page.client).toMatchObject({ code: "BOSS", name: "PT Boss" });

      const logs = await executor(db)
        .select({ action: schema.activityLog.action })
        .from(schema.activityLog)
        .where(
          and(
            eq(schema.activityLog.workspaceId, owner.workspaceId),
            eq(schema.activityLog.entityType, "project"),
          ),
        );
      // Semua log ditulis di satu transaksi test, jadi created_at sama: bandingkan tanpa urutan.
      expect(logs.map((log) => log.action).sort()).toEqual([
        "archived",
        "created",
        "created",
        "deleted",
        "restored",
      ]);
    });
  });

  it("anggota project melihat project-nya walaupun project.view_all dimatikan", async () => {
    await withOwner(async (owner, clientId) => {
      const memberUser = await insertUser("Gita Member");
      const [memberRole] = await executor(db)
        .select({ id: schema.role.id })
        .from(schema.role)
        .where(
          and(
            eq(schema.role.workspaceId, owner.workspaceId),
            eq(schema.role.name, "Member"),
          ),
        );
      await executor(db)
        .update(schema.role)
        .set({ permissions: ["task.create", "task.update"] })
        .where(eq(schema.role.id, memberRole!.id));
      const member = await members.create({
        workspaceId: owner.workspaceId,
        userId: memberUser.user.id,
        roleId: memberRole!.id,
      });
      const gita = (await resolve.execute(memberUser))!;

      const website = await createProject.execute(owner, {
        clientId,
        name: "Website Toko",
      });
      await createProject.execute(owner, { clientId, name: "Aplikasi Kasir" });
      const visible = async () =>
        (await listProjects.execute(gita)).projects.map((p) => p.name);
      expect(await visible()).toEqual([]);

      const add = new AddProjectMember(projects, members, activity, tx);
      await add.execute(owner, { projectId: website.id, memberId: member.id });
      await expect(
        add.execute(owner, { projectId: website.id, memberId: member.id }),
      ).resolves.toMatchObject({ changed: false });
      expect(await visible()).toEqual(["Website Toko"]);
      const page = await getProject.execute(gita, { slug: website.slug });
      expect(page.members.map((m) => m.name)).toEqual(["Gita Member"]);
      expect(page.canManage).toBe(false);

      await new RemoveProjectMember(projects, activity, tx).execute(owner, {
        projectId: website.id,
        userId: memberUser.user.id,
      });
      expect(await visible()).toEqual([]);
      await expect(
        getProject.execute(gita, { slug: website.slug }),
      ).rejects.toBeInstanceOf(NotFoundError);

      const summaries = await executor(db)
        .select({ summary: schema.activityLog.summary })
        .from(schema.activityLog)
        .where(eq(schema.activityLog.entityId, website.id));
      // created_at sama di satu transaksi test: bandingkan tanpa urutan.
      expect(summaries.map((s) => s.summary).sort()).toEqual([
        'Owner Project membuat project "Website Toko"',
        'Owner Project menambahkan Gita Member ke project "Website Toko"',
        'Owner Project mengeluarkan Gita Member dari project "Website Toko"',
      ]);
    });
  });
});
