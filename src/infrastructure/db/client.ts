import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { requireEnv } from "./env";
import * as schema from "./schema";

export type Database = ReturnType<typeof createDatabase>["db"];
export type DbTransaction = Parameters<
  Parameters<Database["transaction"]>[0]
>[0];
/** Koneksi biasa atau transaksi yang sedang berjalan; dipakai repository. */
export type DbExecutor = Database | DbTransaction;

export function createDatabase(url: string) {
  // prepare: false wajib untuk transaction pooler Supabase (port 6543).
  const connection = postgres(url, { prepare: false });
  return {
    db: drizzle({ client: connection, schema }),
    close: () => connection.end(),
  };
}

// Disimpan di globalThis agar hot reload `next dev` tidak membuka koneksi baru terus-menerus.
const globalForDb = globalThis as unknown as {
  taskflowDb?: ReturnType<typeof createDatabase>;
};

/** Koneksi aplikasi bersama, dibuat saat pertama kali dipakai. */
export function getDb(): Database {
  globalForDb.taskflowDb ??= createDatabase(requireEnv("DATABASE_URL"));
  return globalForDb.taskflowDb.db;
}
