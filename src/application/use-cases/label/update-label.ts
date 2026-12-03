import { diffChanges } from "@/domain/entities/activity";
import { ConflictError, NotFoundError } from "@/domain/errors/domain-error";
import type { LabelRepository } from "@/domain/repositories/label-repository";
import type { RequestContext } from "../../context/request-context";
import { updateLabelSchema, type UpdateLabelInput } from "../../dto/label";
import type { ActivityLogger } from "../../ports/activity-logger";
import type { TransactionRunner } from "../../ports/transaction-runner";

/** Ganti nama/warna label. Tanpa perubahan tidak ada yang ditulis maupun dicatat. */
export class UpdateLabel {
  constructor(
    private readonly labels: LabelRepository,
    private readonly activity: ActivityLogger,
    private readonly tx: TransactionRunner,
  ) {}

  async execute(
    ctx: RequestContext,
    input: UpdateLabelInput,
  ): Promise<{ name: string; changed: boolean }> {
    const { labelId, ...fields } = updateLabelSchema.parse(input);
    ctx.require("workspace.manage");
    const { workspaceId } = ctx;

    return this.tx.run(async () => {
      const label = await this.labels.findById(workspaceId, labelId);
      if (!label) throw new NotFoundError("label", labelId);
      const changes = diffChanges(
        { name: label.name, color: label.color },
        fields,
      );
      if (Object.keys(changes).length === 0) {
        return { name: label.name, changed: false };
      }
      if (
        changes.name &&
        (await this.labels.isNameTaken(workspaceId, fields.name, labelId))
      ) {
        throw new ConflictError("label", "name");
      }

      await this.labels.update(workspaceId, labelId, fields);
      await this.activity.log(ctx, {
        entityType: "label",
        entityId: labelId,
        action: "updated",
        entityLabel: fields.name,
        changes,
      });
      return { name: fields.name, changed: true };
    });
  }
}
