import { and, desc, eq, gte, lt, type SQL } from "drizzle-orm";
import type {
  ActivityAction,
  ActivityEntityType,
  ActivityLog,
} from "@/domain/entities/activity";
import type {
  ActivityLogFilter,
  ActivityLogRepository,
} from "@/domain/repositories/activity-log-repository";
import type { Database } from "../db/client";
import { executor } from "../db/drizzle-transaction-runner";
import { activityLog, user } from "../db/schema";

export class DrizzleActivityLogRepository implements ActivityLogRepository {
  constructor(private readonly db: Database) {}

  async list(
    workspaceId: string,
    filter: ActivityLogFilter,
    { limit, offset }: { limit: number; offset: number },
  ): Promise<ActivityLog[]> {
    const conditions: SQL[] = [eq(activityLog.workspaceId, workspaceId)];
    if (filter.actorId)
      conditions.push(eq(activityLog.actorId, filter.actorId));
    if (filter.entityType) {
      conditions.push(eq(activityLog.entityType, filter.entityType));
    }
    if (filter.entityId) {
      conditions.push(eq(activityLog.entityId, filter.entityId));
    }
    if (filter.action) conditions.push(eq(activityLog.action, filter.action));
    if (filter.from) conditions.push(gte(activityLog.createdAt, filter.from));
    if (filter.to) conditions.push(lt(activityLog.createdAt, filter.to));

    const rows = await executor(this.db)
      .select({
        id: activityLog.id,
        workspaceId: activityLog.workspaceId,
        actorId: activityLog.actorId,
        actorName: user.name,
        entityType: activityLog.entityType,
        entityId: activityLog.entityId,
        action: activityLog.action,
        summary: activityLog.summary,
        changes: activityLog.changes,
        createdAt: activityLog.createdAt,
      })
      .from(activityLog)
      .leftJoin(user, eq(user.id, activityLog.actorId))
      .where(and(...conditions))
      .orderBy(desc(activityLog.createdAt), desc(activityLog.id))
      .limit(limit)
      .offset(offset);

    return rows.map((row) => ({
      ...row,
      entityType: row.entityType as ActivityEntityType,
      action: row.action as ActivityAction,
    }));
  }
}
