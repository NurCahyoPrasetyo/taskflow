// @vitest-environment node
import { eq } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";
import type { RequestContext } from "@/application/context/request-context";
import { CreateClient } from "@/application/use-cases/client/create-client";
import { CreateProject } from "@/application/use-cases/project/create-project";
import { ListProjects } from "@/application/use-cases/project/list-projects";
import { CreateRole } from "@/application/use-cases/role/create-role";
import { DeleteRole } from "@/application/use-cases/role/delete-role";
import { ListRoles } from "@/application/use-cases/role/list-roles";
import { RenameRole } from "@/application/use-cases/role/rename-role";
import { UpdateRolePermissions } from "@/application/use-cases/role/update-role-permissions";
import { CreateWorkspace } from "@/application/use-cases/workspace/create-workspace";
import { ResolveRequestContext } from "@/application/use-cases/workspace/resolve-request-context";
import { ConflictError, RoleInUseError } from "@/domain/errors/domain-error";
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

// Banyak query berurutan ke database remote, jadi batas waktu dinaikkan.
describe.skipIf(!url)(
  "role & permission (integrasi)",
  { timeout: 60_000 },
  () => {
    const database = createDatabase(url || "postgres://skipped");
    const { db } = database;
    const tx = new DrizzleTransactionRunner(db);
    const preferences = new DrizzleUserPreferenceRepository(db);
    const members = new DrizzleMemberRepository(db);
    const roles = new DrizzleRoleRepository(db);
    const clients = new DrizzleClientRepository(db);
    const projects = new DrizzleProjectRepository(db);
    const activity = new DrizzleActivityLogger(db);
    const resolve = new ResolveRequestContext(members, preferences);

    afterAll(() => database.close());

    async function insertUser(name: string) {
      const id = `test-${crypto.randomUUID()}`;
      const user = { id, name, email: `${id}@test.local` };
      await executor(db).insert(schema.user).values(user);
      await executor(db).insert(schema.userPreference).values({ userId: id });
      return { user, session: { id: "session", expiresAt: new Date() } };
    }

    /** Owner + workspace + satu Member, di dalam transaksi yang dibatalkan. */
    async function withWorkspace(
      work: (owner: RequestContext, memberUserId: string) => Promise<void>,
    ) {
      await expect(
        tx.run(async () => {
          const ownerUser = await insertUser("Owner Test");
          await new CreateWorkspace(
            new DrizzleWorkspaceRepository(db),
            roles,
            members,
            preferences,
            activity,
            tx,
          ).execute(ownerUser, { name: "Studio Role" });
          const owner = (await resolve.execute(ownerUser))!;

          const memberUser = await insertUser("Member Test");
          const [memberRole] = await executor(db)
            .select({ id: schema.role.id })
            .from(schema.role)
            .where(eq(schema.role.workspaceId, owner.workspaceId))
            .orderBy(schema.role.name)
            .limit(1)
            .offset(1); // Admin, Member, Owner → Member
          await members.create({
            workspaceId: owner.workspaceId,
            userId: memberUser.user.id,
            roleId: memberRole!.id,
          });

          await work(owner, memberUser.user.id);
          throw new Rollback();
        }),
      ).rejects.toBeInstanceOf(Rollback);
    }

    it("daftar role: bawaan di atas dengan jumlah anggota, lalu custom urut nama", async () => {
      await withWorkspace(async (owner) => {
        const create = new CreateRole(roles, activity, tx);
        await create.execute(owner, { name: "Viewer" });
        await create.execute(owner, { name: "akuntan" });
        await expect(
          create.execute(owner, { name: "viewer" }),
        ).rejects.toBeInstanceOf(ConflictError);

        const { roles: list } = await new ListRoles(roles).execute(owner);
        expect(
          list.map(({ name, memberCount }) => [name, memberCount]),
        ).toEqual([
          ["Owner", 1],
          ["Admin", 0],
          ["Member", 1],
          ["akuntan", 0],
          ["Viewer", 0],
        ]);
      });
    });

    it("ganti nama, ubah permission, dan hapus role custom tercatat di log", async () => {
      await withWorkspace(async (owner) => {
        const deps = [roles, activity, tx] as const;
        const viewer = await new CreateRole(...deps).execute(owner, {
          name: "Viewer",
        });
        await new RenameRole(...deps).execute(owner, {
          roleId: viewer.id,
          name: "Pengamat",
        });
        await new UpdateRolePermissions(...deps).execute(owner, {
          roles: [{ roleId: viewer.id, permissions: ["report.view_all"] }],
        });
        expect(
          await roles.findById(owner.workspaceId, viewer.id),
        ).toMatchObject({
          name: "Pengamat",
          permissions: ["report.view_all"],
        });

        await new DeleteRole(...deps).execute(owner, { roleId: viewer.id });
        expect(await roles.findById(owner.workspaceId, viewer.id)).toBeNull();

        const logs = await executor(db)
          .select({
            action: schema.activityLog.action,
            summary: schema.activityLog.summary,
          })
          .from(schema.activityLog)
          .where(eq(schema.activityLog.entityId, viewer.id))
          .orderBy(schema.activityLog.createdAt);
        expect(logs.map((log) => log.action)).toEqual([
          "created",
          "updated",
          "updated",
          "deleted",
        ]);
      });
    });

    it("role yang dipakai anggota tidak bisa dihapus", async () => {
      await withWorkspace(async (owner, memberUserId) => {
        const viewer = await new CreateRole(roles, activity, tx).execute(
          owner,
          {
            name: "Viewer",
          },
        );
        await executor(db)
          .update(schema.member)
          .set({ roleId: viewer.id })
          .where(eq(schema.member.userId, memberUserId));

        expect(await roles.usage(owner.workspaceId, viewer.id)).toEqual({
          members: 1,
          pendingInvitations: 0,
        });
        await expect(
          new DeleteRole(roles, activity, tx).execute(owner, {
            roleId: viewer.id,
          }),
        ).rejects.toBeInstanceOf(RoleInUseError);
      });
    });

    it("project.view_all dimatikan: Member hanya melihat project tempat ia ditambahkan", async () => {
      await withWorkspace(async (owner, memberUserId) => {
        const client = await new CreateClient(clients, activity, tx).execute(
          owner,
          { name: "PT Nusantara" },
        );
        const createProject = new CreateProject(
          clients,
          projects,
          activity,
          tx,
        );
        const website = await createProject.execute(owner, {
          clientId: client.id,
          name: "Website Toko",
        });
        await createProject.execute(owner, {
          clientId: client.id,
          name: "Aplikasi Kasir",
        });
        await executor(db)
          .insert(schema.projectMember)
          .values({ projectId: website.id, userId: memberUserId });

        const memberUser = {
          user: { id: memberUserId, name: "Member Test", email: "" },
          session: { id: "session", expiresAt: new Date() },
        };
        const list = new ListProjects(projects, clients);
        const before = await list.execute((await resolve.execute(memberUser))!);
        expect(before.projects.map((p) => p.name)).toEqual([
          "Aplikasi Kasir",
          "Website Toko",
        ]);

        const { roles: all } = await new ListRoles(roles).execute(owner);
        const memberRole = all.find((r) => r.name === "Member")!;
        await new UpdateRolePermissions(roles, activity, tx).execute(owner, {
          roles: [
            {
              roleId: memberRole.id,
              permissions: ["task.create", "task.update"],
            },
          ],
        });

        const after = await list.execute((await resolve.execute(memberUser))!);
        expect(after.viewAll).toBe(false);
        expect(after.projects.map((p) => p.name)).toEqual(["Website Toko"]);
        expect(
          await projects.findById(owner.workspaceId, website.id, {
            scope: "member",
            userId: "orang-lain",
          }),
        ).toBeNull();
      });
    });
  },
);
