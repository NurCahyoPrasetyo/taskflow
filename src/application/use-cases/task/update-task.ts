import { diffChanges } from "@/domain/entities/activity";
import { taskSnapshot } from "@/domain/entities/task";
import { NotFoundError } from "@/domain/errors/domain-error";
import type { LabelRepository } from "@/domain/repositories/label-repository";
import type { MemberRepository } from "@/domain/repositories/member-repository";
import type { TaskRepository } from "@/domain/repositories/task-repository";
import type { RequestContext } from "../../context/request-context";
import { updateTaskSchema, type UpdateTaskInput } from "../../dto/task";
import type { ActivityLogger } from "../../ports/activity-logger";
import type { TransactionRunner } from "../../ports/transaction-runner";
import { assertAssignable, findVisibleTask } from "./task-helpers";

/**
 * Ubah isian tugas (judul, deskripsi, prioritas, tenggat, penanggung jawab) dan labelnya.
 * Hanya field yang berubah yang dicatat; tanpa perubahan tidak ada yang ditulis.
 */
export class UpdateTask {
  constructor(
    private readonly tasks: TaskRepository,
    private readonly labels: LabelRepository,
    private readonly members: MemberRepository,
    private readonly activity: ActivityLogger,
    private readonly tx: TransactionRunner,
  ) {}

  async execute(
    ctx: RequestContext,
    input: UpdateTaskInput,
  ): Promise<{ title: string; changed: boolean }> {
    const { taskId, labelIds, ...fields } = updateTaskSchema.parse(input);
    ctx.require("task.update");
    const { workspaceId } = ctx;

    return this.tx.run(async () => {
      const before = await findVisibleTask(this.tasks, ctx, taskId);
      const beforeLabels = await this.tasks.listLabels(workspaceId, taskId);
      const afterLabels = await this.labels.findByIds(workspaceId, labelIds);
      if (afterLabels.length !== labelIds.length) {
        throw new NotFoundError("label", labelIds.join(","));
      }

      const changes = diffChanges(
        taskSnapshot(
          before,
          beforeLabels.map((l) => l.name),
        ),
        taskSnapshot(
          fields,
          afterLabels.map((l) => l.name),
        ),
      );
      if (Object.keys(changes).length === 0) {
        return { title: before.title, changed: false };
      }

      if (changes.assigneeId) {
        await assertAssignable(this.members, workspaceId, fields.assigneeId);
      }
      if (changes.labels) {
        await this.tasks.replaceLabels(workspaceId, taskId, labelIds);
      }
      await this.tasks.update(workspaceId, taskId, fields);
      await this.activity.log(ctx, {
        entityType: "task",
        entityId: taskId,
        action: "updated",
        entityLabel: fields.title,
        changes,
      });
      return { title: fields.title, changed: true };
    });
  }
}
