import type { ActivityLogRepository } from "@/domain/repositories/activity-log-repository";
import type { RequestContext } from "../../context/request-context";
import {
  ENTITY_HISTORY_LIMIT,
  entityHistorySchema,
  type ActivityItemDto,
  type EntityHistoryInput,
} from "../../dto/activity";
import { toActivityItem } from "./to-activity-item";

/**
 * Tab Riwayat di detail data (workspace, client, project, tugas): log terbaru satu data.
 * Aturan akses sama dengan halaman Aktivitas: tanpa `activity.view_all` hanya aksi sendiri.
 */
export class GetEntityHistory {
  constructor(private readonly logs: ActivityLogRepository) {}

  async execute(
    ctx: RequestContext,
    input: EntityHistoryInput,
  ): Promise<ActivityItemDto[]> {
    const { entityType, entityId } = entityHistorySchema.parse(input);
    const rows = await this.logs.list(
      ctx.workspaceId,
      {
        entityType,
        entityId,
        actorId: ctx.can("activity.view_all") ? undefined : ctx.user.id,
      },
      { limit: ENTITY_HISTORY_LIMIT, offset: 0 },
    );
    return rows.map(toActivityItem);
  }
}
