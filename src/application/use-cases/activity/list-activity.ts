import type { ActivityLogRepository } from "@/domain/repositories/activity-log-repository";
import type { MemberRepository } from "@/domain/repositories/member-repository";
import type { RequestContext } from "../../context/request-context";
import {
  ACTIVITY_PAGE_SIZE,
  listActivitySchema,
  type ActivityPageDto,
  type ListActivityInput,
} from "../../dto/activity";
import { toActivityItem } from "./to-activity-item";

// Tanggal filter dibaca sebagai hari di Asia/Jakarta (UTC+7, tanpa musim panas).
const JAKARTA_OFFSET = "+07:00";
const DAY_MS = 24 * 60 * 60 * 1000;

const startOfDay = (date: string) =>
  new Date(`${date}T00:00:00${JAKARTA_OFFSET}`);

/**
 * Halaman Aktivitas: log terbaru di workspace aktif dengan filter anggota, jenis data, aksi,
 * dan rentang tanggal. Tanpa `activity.view_all`, user hanya melihat aktivitasnya sendiri.
 */
export class ListActivity {
  constructor(
    private readonly logs: ActivityLogRepository,
    private readonly members: MemberRepository,
  ) {}

  async execute(
    ctx: RequestContext,
    input: ListActivityInput,
  ): Promise<ActivityPageDto> {
    const { page, ...parsed } = listActivitySchema.parse(input);
    const canViewAll = ctx.can("activity.view_all");
    const filter = {
      ...parsed,
      actorId: canViewAll ? parsed.actorId : ctx.user.id,
    };

    const [rows, members] = await Promise.all([
      this.logs.list(
        ctx.workspaceId,
        {
          actorId: filter.actorId,
          entityType: filter.entityType,
          action: filter.action,
          from: filter.from ? startOfDay(filter.from) : undefined,
          to: filter.to
            ? new Date(startOfDay(filter.to).getTime() + DAY_MS)
            : undefined,
        },
        // Satu baris lebih untuk tahu apakah ada halaman berikutnya.
        {
          limit: ACTIVITY_PAGE_SIZE + 1,
          offset: (page - 1) * ACTIVITY_PAGE_SIZE,
        },
      ),
      canViewAll ? this.members.listUsers(ctx.workspaceId) : [],
    ]);

    return {
      items: rows.slice(0, ACTIVITY_PAGE_SIZE).map(toActivityItem),
      page,
      hasNextPage: rows.length > ACTIVITY_PAGE_SIZE,
      filter,
      members,
      canViewAll,
    };
  }
}
