import type { TaskRepository } from "@/domain/repositories/task-repository";
import type { RequestContext } from "../../context/request-context";
import { taskIdSchema, type TaskIdInput } from "../../dto/task";
import type { ActivityLogger } from "../../ports/activity-logger";
import type { TransactionRunner } from "../../ports/transaction-runner";
import { deleteTaskPermission, findVisibleTask } from "./task-helpers";

/**
 * Hapus tugas (soft delete, bisa dipulihkan lewat `RestoreTask`). Tugas buatan orang lain
 * butuh `task.delete_any`; checklist dan labelnya tetap tersimpan selama dihapus.
 */
export class DeleteTask {
  constructor(
    private readonly tasks: TaskRepository,
    private readonly activity: ActivityLogger,
    private readonly tx: TransactionRunner,
  ) {}

  async execute(
    ctx: RequestContext,
    input: TaskIdInput,
  ): Promise<{ title: string }> {
    const { taskId } = taskIdSchema.parse(input);

    return this.tx.run(async () => {
      const task = await findVisibleTask(this.tasks, ctx, taskId);
      ctx.require(deleteTaskPermission(ctx, task));
      await this.tasks.softDelete(ctx.workspaceId, taskId);
      await this.activity.log(ctx, {
        entityType: "task",
        entityId: taskId,
        action: "deleted",
        entityLabel: task.title,
      });
      return { title: task.title };
    });
  }
}
