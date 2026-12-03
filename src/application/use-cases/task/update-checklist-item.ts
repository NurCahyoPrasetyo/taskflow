import { diffChanges } from "@/domain/entities/activity";
import type { TaskRepository } from "@/domain/repositories/task-repository";
import type { RequestContext } from "../../context/request-context";
import {
  updateChecklistItemSchema,
  type UpdateChecklistItemInput,
} from "../../dto/task";
import type { ActivityLogger } from "../../ports/activity-logger";
import type { TransactionRunner } from "../../ports/transaction-runner";
import {
  checklistSnapshot,
  findChecklistItem,
  findVisibleTask,
} from "./task-helpers";

/** Centang/hapus centang atau ganti teks satu poin checklist. Tanpa perubahan tidak dicatat. */
export class UpdateChecklistItem {
  constructor(
    private readonly tasks: TaskRepository,
    private readonly activity: ActivityLogger,
    private readonly tx: TransactionRunner,
  ) {}

  async execute(
    ctx: RequestContext,
    input: UpdateChecklistItemInput,
  ): Promise<{ changed: boolean }> {
    const { taskId, itemId, ...fields } =
      updateChecklistItemSchema.parse(input);
    ctx.require("task.update");
    const { workspaceId } = ctx;

    return this.tx.run(async () => {
      const task = await findVisibleTask(this.tasks, ctx, taskId);
      const { item } = await findChecklistItem(
        this.tasks,
        workspaceId,
        taskId,
        itemId,
      );
      const before = checklistSnapshot(item);
      const after = checklistSnapshot({
        title: fields.title ?? item.title,
        isDone: fields.isDone ?? item.isDone,
      });
      const changes = diffChanges(
        { checklistItem: before },
        {
          checklistItem: after,
        },
      );
      if (Object.keys(changes).length === 0) return { changed: false };

      await this.tasks.updateChecklistItem(workspaceId, taskId, itemId, fields);
      await this.activity.log(ctx, {
        entityType: "task",
        entityId: taskId,
        action: "updated",
        entityLabel: task.title,
        changes,
      });
      return { changed: true };
    });
  }
}
