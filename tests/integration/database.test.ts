// @vitest-environment node
import { count, eq } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";
import { createDatabase } from "@/infrastructure/db/client";
import {
  DrizzleTransactionRunner,
  executor,
} from "@/infrastructure/db/drizzle-transaction-runner";
import * as schema from "@/infrastructure/db/schema";
import { DEMO_WORKSPACE_ID, seedDemoData } from "@/infrastructure/db/seed";

// Butuh database dev yang sudah dimigrasi (npm run db:migrate). Dilewati bila DATABASE_URL kosong.
// Semua perubahan dibatalkan di akhir test, jadi data di database tidak bertambah.
const url = process.env.DATABASE_URL ?? "";

class Rollback extends Error {}

describe.skipIf(!url)("database (integrasi)", () => {
  // postgres-js baru membuka koneksi saat query pertama, jadi aman meski test dilewati.
  const database = createDatabase(url || "postgres://skipped");
  const { db } = database;
  const runner = new DrizzleTransactionRunner(db);

  afterAll(() => database.close());

  async function insideRollback(work: () => Promise<void>) {
    await expect(
      runner.run(async () => {
        await work();
        throw new Rollback();
      }),
    ).rejects.toBeInstanceOf(Rollback);
  }

  it("menyimpan dan membaca task, lalu batal saat transaksi gagal", async () => {
    const userId = `test-${crypto.randomUUID()}`;
    let taskId = "";

    await insideRollback(async () => {
      const tx = executor(db);
      await tx
        .insert(schema.user)
        .values({ id: userId, name: "Test", email: `${userId}@test.local` });
      const [ws] = await tx
        .insert(schema.workspace)
        .values({ name: "Test", slug: userId, ownerId: userId })
        .returning();
      const [cl] = await tx
        .insert(schema.client)
        .values({
          workspaceId: ws!.id,
          code: "TST",
          name: "Test",
          createdBy: userId,
        })
        .returning();
      const [pr] = await tx
        .insert(schema.project)
        .values({
          workspaceId: ws!.id,
          clientId: cl!.id,
          name: "Test",
          slug: "test",
          createdBy: userId,
        })
        .returning();
      const [created] = await tx
        .insert(schema.task)
        .values({
          workspaceId: ws!.id,
          projectId: pr!.id,
          title: "Task integrasi",
          createdBy: userId,
        })
        .returning();
      taskId = created!.id;

      const [found] = await tx
        .select()
        .from(schema.task)
        .where(eq(schema.task.id, taskId));
      expect(found).toMatchObject({
        title: "Task integrasi",
        status: "todo",
        priority: 2,
        deletedAt: null,
      });
    });

    const afterRollback = await db
      .select()
      .from(schema.task)
      .where(eq(schema.task.id, taskId));
    expect(afterRollback).toEqual([]);
  });

  it("seed bisa dijalankan ulang tanpa duplikat", async () => {
    await insideRollback(async () => {
      const tx = executor(db);
      await seedDemoData(tx);
      await seedDemoData(tx);

      const total = async (
        table:
          | typeof schema.role
          | typeof schema.member
          | typeof schema.client
          | typeof schema.project
          | typeof schema.task,
      ) => {
        const [row] = await tx
          .select({ value: count() })
          .from(table)
          .where(eq(table.workspaceId, DEMO_WORKSPACE_ID));
        return row!.value;
      };
      expect(await total(schema.role)).toBe(3);
      expect(await total(schema.member)).toBe(1);
      expect(await total(schema.client)).toBe(2);
      expect(await total(schema.project)).toBe(3);
      expect(await total(schema.task)).toBe(10);
    });
  }, 30_000);
});
