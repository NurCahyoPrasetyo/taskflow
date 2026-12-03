import { diffChanges } from "@/domain/entities/activity";
import { ConflictError } from "@/domain/errors/domain-error";
import type { LabelRepository } from "@/domain/repositories/label-repository";
import type { RequestContext } from "../../context/request-context";
import {
  createLabelSchema,
  type CreateLabelInput,
  type LabelDto,
} from "../../dto/label";
import type { ActivityLogger } from "../../ports/activity-logger";
import type { TransactionRunner } from "../../ports/transaction-runner";

/** Tambah label workspace. Nama dobel (tanpa beda huruf besar/kecil) → `ConflictError`. */
export class CreateLabel {
  constructor(
    private readonly labels: LabelRepository,
    private readonly activity: ActivityLogger,
    private readonly tx: TransactionRunner,
  ) {}

  async execute(
    ctx: RequestContext,
    input: CreateLabelInput,
  ): Promise<LabelDto> {
    const data = createLabelSchema.parse(input);
    ctx.require("workspace.manage");
    const { workspaceId } = ctx;

    return this.tx.run(async () => {
      if (await this.labels.isNameTaken(workspaceId, data.name)) {
        throw new ConflictError("label", "name");
      }
      const label = await this.labels.create({ ...data, workspaceId });
      await this.activity.log(ctx, {
        entityType: "label",
        entityId: label.id,
        action: "created",
        entityLabel: label.name,
        changes: diffChanges({}, { name: label.name, color: label.color }),
      });
      return { id: label.id, name: label.name, color: label.color };
    });
  }
}
