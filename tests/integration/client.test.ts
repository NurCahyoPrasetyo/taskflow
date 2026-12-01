// @vitest-environment node
import { and, eq } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";
import type { RequestContext } from "@/application/context/request-context";
import { CreateClient } from "@/application/use-cases/client/create-client";
import { DeleteClient } from "@/application/use-cases/client/delete-client";
import { GetClient } from "@/application/use-cases/client/get-client";
import { ListClients } from "@/application/use-cases/client/list-clients";
import { RestoreClient } from "@/application/use-cases/client/restore-client";
import { SetClientStatus } from "@/application/use-cases/client/set-client-status";
import { UpdateClient } from "@/application/use-cases/client/update-client";
import { CreateProject } from "@/application/use-cases/project/create-project";
import { CreateWorkspace } from "@/application/use-cases/workspace/create-workspace";
import { ResolveRequestContext } from "@/application/use-cases/workspace/resolve-request-context";
import {
  ClientInUseError,
  ConflictError,
  NotFoundError,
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

describe.skipIf(!url)("client (integrasi)", { timeout: 60_000 }, () => {
  const database = createDatabase(url || "postgres://skipped");
  const { db } = database;
  const tx = new DrizzleTransactionRunner(db);
  const preferences = new DrizzleUserPreferenceRepository(db);
  const members = new DrizzleMemberRepository(db);
  const clients = new DrizzleClientRepository(db);
  const projects = new DrizzleProjectRepository(db);
  const activity = new DrizzleActivityLogger(db);
  const deps = [clients, activity, tx] as const;

  afterAll(() => database.close());

  /** Owner + workspace baru di dalam transaksi yang dibatalkan. */
  async function withOwner(work: (owner: RequestContext) => Promise<void>) {
    await expect(
      tx.run(async () => {
        const id = `test-${crypto.randomUUID()}`;
        const user = { id, name: "Owner Client", email: `${id}@test.local` };
        await executor(db).insert(schema.user).values(user);
        await executor(db).insert(schema.userPreference).values({ userId: id });
        const ownerUser = {
          user,
          session: { id: "session", expiresAt: new Date() },
        };
        await new CreateWorkspace(
          new DrizzleWorkspaceRepository(db),
          new DrizzleRoleRepository(db),
          members,
          preferences,
          activity,
          tx,
        ).execute(ownerUser, { name: "Studio Client" });
        const owner = await new ResolveRequestContext(
          members,
          preferences,
        ).execute(ownerUser);
        await work(owner!);
        throw new Rollback();
      }),
    ).rejects.toBeInstanceOf(Rollback);
  }

  it("cari, saring status, dan hitung project aktif", async () => {
    await withOwner(async (owner) => {
      const create = new CreateClient(...deps);
      const nusa = await create.execute(owner, {
        name: "PT Nusantara Digital",
        picName: "Budi 50%",
      });
      const sarfat = await create.execute(owner, { name: "Sarfat Ranch" });
      const project = await new CreateProject(
        clients,
        projects,
        activity,
        tx,
      ).execute(owner, { clientId: nusa.id, name: "Website" });
      await new CreateProject(clients, projects, activity, tx).execute(owner, {
        clientId: nusa.id,
        name: "Arsip",
      });
      await executor(db)
        .update(schema.project)
        .set({ status: "archived" })
        .where(
          and(
            eq(schema.project.workspaceId, owner.workspaceId),
            eq(schema.project.name, "Arsip"),
          ),
        );
      await new SetClientStatus(...deps).execute(owner, {
        clientId: sarfat.id,
        isActive: false,
      });

      const list = new ListClients(clients);
      const all = await list.execute(owner);
      expect(
        all.clients.map(({ code, activeProjectCount, isActive }) => [
          code,
          activeProjectCount,
          isActive,
        ]),
      ).toEqual([
        ["NUSA", 1, true],
        ["SARF", 0, false],
      ]);
      expect(
        (await list.execute(owner, { search: "50%" })).clients.map(
          (c) => c.code,
        ),
      ).toEqual(["NUSA"]);
      // "%" dicari apa adanya, bukan sebagai pola.
      expect(
        (await list.execute(owner, { search: "%" })).clients.map((c) => c.code),
      ).toEqual(["NUSA"]);
      expect(
        (await list.execute(owner, { status: "inactive" })).clients.map(
          (c) => c.code,
        ),
      ).toEqual(["SARF"]);

      const detail = await new GetClient(clients, projects).execute(owner, {
        clientId: nusa.id,
      });
      expect(detail.projects.map((p) => [p.name, p.status])).toEqual([
        ["Arsip", "archived"],
        ["Website", "active"],
      ]);
      expect(project.slug).toBe("website");
    });
  });

  it("ubah, tolak kode dobel, hapus dengan aturan project aktif, lalu pulihkan", async () => {
    await withOwner(async (owner) => {
      const create = new CreateClient(...deps);
      await create.execute(owner, { name: "Sarfat", code: "SARF" });
      const nusa = await create.execute(owner, { name: "Nusantara" });

      await expect(
        new UpdateClient(...deps).execute(owner, {
          clientId: nusa.id,
          name: "Nusantara",
          code: "sarf",
        }),
      ).rejects.toBeInstanceOf(ConflictError);
      await new UpdateClient(...deps).execute(owner, {
        clientId: nusa.id,
        name: "Nusantara",
        code: "NUSA",
        email: "halo@nusantara.id",
        color: "#16a34a",
      });
      expect(await clients.findById(owner.workspaceId, nusa.id)).toMatchObject({
        email: "halo@nusantara.id",
        color: "#16a34a",
      });

      await new CreateProject(clients, projects, activity, tx).execute(owner, {
        clientId: nusa.id,
        name: "Website",
      });
      const remove = new DeleteClient(...deps);
      await expect(
        remove.execute(owner, { clientId: nusa.id }),
      ).rejects.toEqual(new ClientInUseError(1));

      await executor(db)
        .update(schema.project)
        .set({ status: "archived" })
        .where(eq(schema.project.clientId, nusa.id));
      await remove.execute(owner, { clientId: nusa.id });
      expect(await clients.findById(owner.workspaceId, nusa.id)).toBeNull();
      await expect(
        new GetClient(clients, projects).execute(owner, { clientId: nusa.id }),
      ).rejects.toBeInstanceOf(NotFoundError);
      // Kode client yang dihapus tetap terpakai (index unik).
      await expect(
        create.execute(owner, { name: "Nusa Baru", code: "NUSA" }),
      ).rejects.toBeInstanceOf(ConflictError);

      await new RestoreClient(...deps).execute(owner, { clientId: nusa.id });
      expect(await clients.findById(owner.workspaceId, nusa.id)).not.toBeNull();

      const logs = await executor(db)
        .select({ action: schema.activityLog.action })
        .from(schema.activityLog)
        .where(
          and(
            eq(schema.activityLog.workspaceId, owner.workspaceId),
            eq(schema.activityLog.entityId, nusa.id),
          ),
        );
      // Satu transaksi = waktu now() yang sama, jadi urutan tidak dibandingkan.
      expect(logs.map((log) => log.action).sort()).toEqual([
        "created",
        "deleted",
        "restored",
        "updated",
      ]);
    });
  });
});
