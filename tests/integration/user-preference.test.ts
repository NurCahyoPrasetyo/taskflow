// @vitest-environment node
import { afterAll, describe, expect, it } from "vitest";
import { createDatabase } from "@/infrastructure/db/client";
import {
  DrizzleTransactionRunner,
  executor,
} from "@/infrastructure/db/drizzle-transaction-runner";
import * as schema from "@/infrastructure/db/schema";
import { DrizzleUserPreferenceRepository } from "@/infrastructure/repositories/drizzle-user-preference-repository";

// Butuh database dev yang sudah dimigrasi. Semua perubahan dibatalkan di akhir test.
const url = process.env.DATABASE_URL ?? "";

class Rollback extends Error {}

describe.skipIf(!url)("DrizzleUserPreferenceRepository (integrasi)", () => {
  const database = createDatabase(url || "postgres://skipped");
  const { db } = database;
  const runner = new DrizzleTransactionRunner(db);
  const preferences = new DrizzleUserPreferenceRepository(db);

  afterAll(() => database.close());

  async function withUser(work: (userId: string) => Promise<void>) {
    const userId = `test-${crypto.randomUUID()}`;
    await expect(
      runner.run(async () => {
        await executor(db)
          .insert(schema.user)
          .values({ id: userId, name: "Test", email: `${userId}@test.local` });
        await work(userId);
        throw new Rollback();
      }),
    ).rejects.toBeInstanceOf(Rollback);
  }

  it("membaca dan menyimpan versi What's New terakhir", async () => {
    await withUser(async (userId) => {
      await executor(db).insert(schema.userPreference).values({ userId });
      expect(await preferences.findLastSeenVersion(userId)).toBeNull();

      await preferences.saveLastSeenVersion(userId, "0.5.0");
      expect(await preferences.findLastSeenVersion(userId)).toBe("0.5.0");
    });
  });

  it("membuat baris preferensi bila belum ada", async () => {
    await withUser(async (userId) => {
      await preferences.saveLastSeenVersion(userId, "0.5.0");
      expect(await preferences.findLastSeenVersion(userId)).toBe("0.5.0");
    });
  });
});
