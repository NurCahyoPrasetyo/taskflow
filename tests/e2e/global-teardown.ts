import { inArray, like } from "drizzle-orm";
import { createDatabase } from "../../src/infrastructure/db/client";
import { loadLocalEnv } from "../../src/infrastructure/db/load-local-env";
import { user, workspace } from "../../src/infrastructure/db/schema";
import { E2E_EMAIL_DOMAIN } from "./e2e-users";

// Menghapus user buatan e2e beserta workspace miliknya. Workspace dihapus lebih dulu karena
// owner_id menahan penghapusan user; isinya (role, member, client, project, task) ikut
// terhapus lewat cascade, begitu juga session, account, dan user_preference milik user.
export default async function globalTeardown() {
  loadLocalEnv();
  const url = process.env.DATABASE_URL;
  if (!url) return;
  const database = createDatabase(url);
  try {
    const e2eUsers = database.db
      .select({ id: user.id })
      .from(user)
      .where(like(user.email, `%@${E2E_EMAIL_DOMAIN}`));
    await database.db
      .delete(workspace)
      .where(inArray(workspace.ownerId, e2eUsers));
    await database.db
      .delete(user)
      .where(like(user.email, `%@${E2E_EMAIL_DOMAIN}`));
  } finally {
    await database.close();
  }
}
