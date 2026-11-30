import { describe, expect, it, vi } from "vitest";
import type { Database, DbTransaction } from "./client";
import {
  DrizzleTransactionRunner,
  executor,
} from "./drizzle-transaction-runner";

function fakeDatabase() {
  const tx = { name: "tx" } as unknown as DbTransaction;
  const transaction = vi.fn(
    async (work: (tx: DbTransaction) => Promise<unknown>) => work(tx),
  );
  const db = { transaction } as unknown as Database;
  return { db, tx, transaction };
}

describe("DrizzleTransactionRunner", () => {
  it("memakai transaksi di dalam run dan koneksi biasa di luarnya", async () => {
    const { db, tx } = fakeDatabase();
    const runner = new DrizzleTransactionRunner(db);

    expect(executor(db)).toBe(db);
    const inside = await runner.run(async () => executor(db));
    expect(inside).toBe(tx);
    expect(executor(db)).toBe(db);
  });

  it("panggilan bersarang ikut transaksi luar", async () => {
    const { db, tx, transaction } = fakeDatabase();
    const runner = new DrizzleTransactionRunner(db);

    const nested = await runner.run(() => runner.run(async () => executor(db)));

    expect(nested).toBe(tx);
    expect(transaction).toHaveBeenCalledTimes(1);
  });

  it("meneruskan error dari pekerjaan", async () => {
    const { db } = fakeDatabase();
    const runner = new DrizzleTransactionRunner(db);

    await expect(
      runner.run(async () => {
        throw new Error("gagal");
      }),
    ).rejects.toThrow("gagal");
  });
});
