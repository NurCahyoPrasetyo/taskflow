import { NotFoundError } from "@/domain/errors/domain-error";
import type { TaskRepository } from "@/domain/repositories/task-repository";
import {
  projectVisibility,
  type RequestContext,
} from "../../context/request-context";
import { taskIdSchema, type TaskIdInput } from "../../dto/task";
import type { ActivityLogger } from "../../ports/activity-logger";
import type { TransactionRunner } from "../../ports/transaction-runner";
import { deleteTaskPermission } from "./task-helpers";

/** Pulihkan tugas yang dihapus (tombol Urungkan); hak aksesnya sama dengan menghapus. */
export class RestoreTask {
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
      const task = await this.tasks.findDeletedById(
        ctx.workspaceId,
        taskId,
        projectVisibility(ctx),
      );
      if (!task) throw new NotFoundError("task", taskId);
      ctx.require(deleteTaskPermission(ctx, task));

      await this.tasks.restore(ctx.workspaceId, taskId);
      await this.activity.log(ctx, {
        entityType: "task",
        entityId: taskId,
        action: "restored",
        entityLabel: task.title,
      });
      return { title: task.title };
    });
  }
}
