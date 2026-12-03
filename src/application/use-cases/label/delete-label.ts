import { NotFoundError } from "@/domain/errors/domain-error";
import type { LabelRepository } from "@/domain/repositories/label-repository";
import type { RequestContext } from "../../context/request-context";
import { labelIdSchema, type LabelIdInput } from "../../dto/label";
import type { ActivityLogger } from "../../ports/activity-logger";
import type { TransactionRunner } from "../../ports/transaction-runner";

/**
 * Hapus permanen label; label ikut lepas dari semua tugas (tidak bisa diurungkan, jadi UI
 * memakai dialog konfirmasi).
 */
export class DeleteLabel {
  constructor(
    private readonly labels: LabelRepository,
    private readonly activity: ActivityLogger,
    private readonly tx: TransactionRunner,
  ) {}

  async execute(ctx: RequestContext, input: LabelIdInput): Promise<void> {
    const { labelId } = labelIdSchema.parse(input);
    ctx.require("workspace.manage");

    await this.tx.run(async () => {
      const label = await this.labels.findById(ctx.workspaceId, labelId);
      if (!label) throw new NotFoundError("label", labelId);
      await this.labels.delete(ctx.workspaceId, labelId);
      await this.activity.log(ctx, {
        entityType: "label",
        entityId: labelId,
        action: "deleted",
        entityLabel: label.name,
      });
    });
  }
}
