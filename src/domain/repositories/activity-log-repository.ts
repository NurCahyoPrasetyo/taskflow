import type {
  ActivityAction,
  ActivityEntityType,
  ActivityLog,
} from "../entities/activity";

export type ActivityLogFilter = {
  actorId?: string;
  entityType?: ActivityEntityType;
  entityId?: string;
  action?: ActivityAction;
  /** Batas bawah (inklusif). */
  from?: Date;
  /** Batas atas (eksklusif). */
  to?: Date;
};

/** Baca log aktivitas. Penulisan lewat port `ActivityLogger` di application. */
export interface ActivityLogRepository {
  /** Terbaru di atas, beserta nama pelakunya. */
  list(
    workspaceId: string,
    filter: ActivityLogFilter,
    page: { limit: number; offset: number },
  ): Promise<ActivityLog[]>;
}
