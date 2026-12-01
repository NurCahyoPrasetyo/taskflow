import type { ActivityLog } from "@/domain/entities/activity";
import type { ActivityItemDto } from "../../dto/activity";

export function toActivityItem(log: ActivityLog): ActivityItemDto {
  return {
    id: log.id,
    summary: log.summary,
    actorName: log.actorName,
    entityType: log.entityType,
    entityId: log.entityId,
    action: log.action,
    changes: log.changes,
    createdAt: log.createdAt.toISOString(),
  };
}
