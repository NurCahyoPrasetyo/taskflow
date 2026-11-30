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
    // Upsert: user lama yang belum punya baris preferensi tetap bisa ditandai.
    await executor(this.db)
      .insert(userPreference)
      .values({ userId, lastSeenVersion: version })
      .onConflictDoUpdate({
        target: userPreference.userId,
        set: { lastSeenVersion: version, updatedAt: new Date() },
      });
  }
}
