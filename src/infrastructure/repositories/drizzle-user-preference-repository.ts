import { eq } from "drizzle-orm";
import type { UserPreferenceRepository } from "@/domain/repositories/user-preference-repository";
import type { Database } from "../db/client";
import { executor } from "../db/drizzle-transaction-runner";
import { userPreference } from "../db/schema";

export class DrizzleUserPreferenceRepository implements UserPreferenceRepository {
  constructor(private readonly db: Database) {}

  async findLastSeenVersion(userId: string): Promise<string | null> {
    const [row] = await executor(this.db)
      .select({ lastSeenVersion: userPreference.lastSeenVersion })
      .from(userPreference)
      .where(eq(userPreference.userId, userId));
    return row?.lastSeenVersion ?? null;
  }

  async saveLastSeenVersion(userId: string, version: string): Promise<void> {
    await this.upsert(userId, { lastSeenVersion: version });
  }

  async findDefaultWorkspaceId(userId: string): Promise<string | null> {
    const [row] = await executor(this.db)
      .select({ defaultWorkspaceId: userPreference.defaultWorkspaceId })
      .from(userPreference)
      .where(eq(userPreference.userId, userId));
    return row?.defaultWorkspaceId ?? null;
  }

  async saveDefaultWorkspaceId(
    userId: string,
    workspaceId: string,
  ): Promise<void> {
    await this.upsert(userId, { defaultWorkspaceId: workspaceId });
  }

  // Upsert: user lama yang belum punya baris preferensi tetap bisa disimpan.
  private async upsert(
    userId: string,
    values: Partial<
      Pick<
        typeof userPreference.$inferInsert,
        "lastSeenVersion" | "defaultWorkspaceId"
      >
    >,
  ) {
    await executor(this.db)
      .insert(userPreference)
      .values({ userId, ...values })
      .onConflictDoUpdate({
        target: userPreference.userId,
        set: { ...values, updatedAt: new Date() },
      });
  }
}
