import { defineConfig } from "drizzle-kit";
import { requireEnv } from "./src/infrastructure/db/env";
import { loadLocalEnv } from "./src/infrastructure/db/load-local-env";

loadLocalEnv();

// `generate` dan `check` hanya membaca schema.ts, tidak butuh koneksi database.
const offline = ["generate", "check"].some((command) =>
  process.argv.includes(command),
);

// drizzle-kit memakai session pooler (DIRECT_URL); aplikasi memakai DATABASE_URL.
export default defineConfig({
  schema: "./src/infrastructure/db/schema.ts",
  out: "./src/infrastructure/db/migrations",
  dialect: "postgresql",
  dbCredentials: {
    url: offline ? (process.env.DIRECT_URL ?? "") : requireEnv("DIRECT_URL"),
  },
  strict: true,
  verbose: true,
});
