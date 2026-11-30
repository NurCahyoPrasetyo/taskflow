import { is } from "drizzle-orm";
import { getTableConfig, PgTable } from "drizzle-orm/pg-core";
import { describe, expect, it } from "vitest";
import * as schema from "./schema";

describe("schema", () => {
  // Tanpa RLS, tabel di schema public bisa dibaca siapa pun lewat Supabase Data API
  // memakai publishable key. Setiap tabel baru wajib memanggil .enableRLS().
  it("semua tabel mengaktifkan row level security", () => {
    const tables = Object.values(schema).filter((value) => is(value, PgTable));
    expect(tables.length).toBeGreaterThan(0);

    const withoutRls = tables
      .map((table) => getTableConfig(table))
      .filter((config) => !config.enableRLS)
      .map((config) => config.name);
    expect(withoutRls).toEqual([]);
  });
});
