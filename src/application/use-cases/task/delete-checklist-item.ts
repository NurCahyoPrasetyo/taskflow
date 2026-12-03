import type { TaskRepository } from "@/domain/repositories/task-repository";
import type { RequestContext } from "../../context/request-context";
import {
  checklistItemIdSchema,
  type ChecklistItemIdInput,
} from "../../dto/task";
import type { ActivityLogger } from "../../ports/activity-logger";
import type { TransactionRunner } from "../../ports/transaction-runner";
import {
  checklistSnapshot,
  findChecklistItem,
  findVisibleTask,
} from "./task-helpers";

/** Hapus satu poin checklist. */
export class DeleteChecklistItem {
  constructor(
    private readonly tasks: TaskRepository,
    private readonly activity: ActivityLogger,
    private readonly tx: TransactionRunner,
  ) {}

  async execute(
    ctx: RequestContext,
    input: ChecklistItemIdInput,
  ): Promise<void> {
    const { taskId, itemId } = checklistItemIdSchema.parse(input);
    ctx.require("task.update");
    const { workspaceId } = ctx;

    await this.tx.run(async () => {
      const task = await findVisibleTask(this.tasks, ctx, taskId);
      const { item } = await findChecklistItem(
        this.tasks,
        workspaceId,
        taskId,
        itemId,
      );
      await this.tasks.deleteChecklistItem(workspaceId, taskId, itemId);
      await this.activity.log(ctx, {
        entityType: "task",
        entityId: taskId,
        action: "updated",
        entityLabel: task.title,
        changes: {
          checklistItem: { before: checklistSnapshot(item), after: null },
        },
      });
    });
  }
}
