import { like } from "drizzle-orm";
import { createDatabase } from "../../src/infrastructure/db/client";
import { loadLocalEnv } from "../../src/infrastructure/db/load-local-env";
import { user } from "../../src/infrastructure/db/schema";
import { E2E_EMAIL_DOMAIN } from "./e2e-users";

// Menghapus user buatan e2e; session, account, dan user_preference ikut terhapus (cascade).
export default async function globalTeardown() {
  loadLocalEnv();
  const url = process.env.DATABASE_URL;
  if (!url) return;
  const database = createDatabase(url);
  try {
    await database.db
      .delete(user)
      .where(like(user.email, `%@${E2E_EMAIL_DOMAIN}`));
  } finally {
    await database.close();
  }
}
