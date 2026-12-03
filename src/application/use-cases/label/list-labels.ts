import type { LabelRepository } from "@/domain/repositories/label-repository";
import type { RequestContext } from "../../context/request-context";
import type { LabelPageDto } from "../../dto/label";

/** Pengaturan → Label: semua anggota boleh melihat; mengubah butuh `workspace.manage`. */
export class ListLabels {
  constructor(private readonly labels: LabelRepository) {}

  async execute(ctx: RequestContext): Promise<LabelPageDto> {
    const labels = await this.labels.list(ctx.workspaceId);
    return {
      labels: labels.map(({ id, name, color, taskCount }) => ({
        id,
        name,
        color,
        taskCount,
      })),
      canManage: ctx.can("workspace.manage"),
    };
  }
}
