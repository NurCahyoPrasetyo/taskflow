import { eq } from "drizzle-orm";
import type { Database } from "../db/client";
import { executor } from "../db/drizzle-transaction-runner";
import { user } from "../db/schema";
import { DrizzleMemberRepository } from "../repositories/drizzle-member-repository";
import { DrizzleUserPreferenceRepository } from "../repositories/drizzle-user-preference-repository";
import { DrizzleActivityLogger } from "./drizzle-activity-logger";

type SessionInfo = {
  userId: string;
  ipAddress?: string | null;
  userAgent?: string | null;
};

/**
 * Catat masuk/keluar di workspace aktif user (dipanggil dari hook sesi Better Auth).
 * User yang belum punya workspace, misal tepat setelah daftar, tidak dicatat karena setiap
 * log harus milik satu workspace.
 */
export async function logSessionActivity(
  db: Database,
  session: SessionInfo,
  action: "logged_in" | "logged_out",
): Promise<void> {
  const [actor] = await executor(db)
    .select({ id: user.id, name: user.name })
    .from(user)
    .where(eq(user.id, session.userId));
  if (!actor) return;

  const preferred = await new DrizzleUserPreferenceRepository(
    db,
  ).findDefaultWorkspaceId(actor.id);
  const membership = await new DrizzleMemberRepository(db).findActiveMembership(
    actor.id,
    preferred,
  );
  if (!membership) return;

  const logger = new DrizzleActivityLogger(db, async () => ({
    ip: session.ipAddress ?? undefined,
    userAgent: session.userAgent ?? undefined,
  }));
  await logger.log(
    { workspaceId: membership.workspaceId, user: actor },
    { entityType: "user", entityId: actor.id, action, entityLabel: actor.name },
  );
}

/**
 * Versi hook: gagal mencatat tidak boleh membuat masuk/keluar gagal, jadi error hanya
 * ditulis ke log server.
 */
export async function logSessionActivitySafely(
  db: Database,
  session: SessionInfo,
  action: "logged_in" | "logged_out",
): Promise<void> {
  try {
    await logSessionActivity(db, session, action);
  } catch (error) {
    console.error(`Gagal mencatat ${action} ke log aktivitas`, error);
  }
}
