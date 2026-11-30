import { AsyncLocalStorage } from "node:async_hooks";
import type { TransactionRunner } from "@/application/ports/transaction-runner";
import type { Database, DbExecutor, DbTransaction } from "./client";

const currentTransaction = new AsyncLocalStorage<DbTransaction>();

export class DrizzleTransactionRunner implements TransactionRunner {
  constructor(private readonly db: Database) {}

  run<T>(work: () => Promise<T>): Promise<T> {
    // Panggilan bersarang ikut transaksi luar agar log aktivitas dan data tetap satu commit.
    if (currentTransaction.getStore()) return work();
    return this.db.transaction((tx) => currentTransaction.run(tx, work));
  }
}

/** Transaksi aktif bila dipanggil di dalam `TransactionRunner.run`, selain itu `db`. */
export function executor(db: Database): DbExecutor {
  return currentTransaction.getStore() ?? db;
}
