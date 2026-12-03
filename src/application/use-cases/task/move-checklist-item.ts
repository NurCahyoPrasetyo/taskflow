import type { TaskRepository } from "@/domain/repositories/task-repository";
import type { RequestContext } from "../../context/request-context";
import {
  moveChecklistItemSchema,
  type MoveChecklistItemInput,
} from "../../dto/task";
import type { ActivityLogger } from "../../ports/activity-logger";
import type { TransactionRunner } from "../../ports/transaction-runner";
import { findChecklistItem, findVisibleTask } from "./task-helpers";

/**
 * Geser satu poin checklist ke atas/bawah (tukar posisi dengan tetangganya). Poin paling atas
 * yang digeser ke atas tidak berubah dan tidak dicatat.
 */
export class MoveChecklistItem {
  constructor(
    private readonly tasks: TaskRepository,
    private readonly activity: ActivityLogger,
    private readonly tx: TransactionRunner,
  ) {}

  async execute(
    ctx: RequestContext,
    input: MoveChecklistItemInput,
  ): Promise<{ changed: boolean }> {
    const { taskId, itemId, direction } = moveChecklistItemSchema.parse(input);
    ctx.require("task.update");
    const { workspaceId } = ctx;

    return this.tx.run(async () => {
      const task = await findVisibleTask(this.tasks, ctx, taskId);
      const { item, checklist } = await findChecklistItem(
        this.tasks,
        workspaceId,
        taskId,
        itemId,
      );
      const index = checklist.indexOf(item);
      const neighbor = checklist[direction === "up" ? index - 1 : index + 1];
      if (!neighbor) return { changed: false };

      await this.tasks.updateChecklistItem(workspaceId, taskId, item.id, {
        position: neighbor.position,
      });
      await this.tasks.updateChecklistItem(workspaceId, taskId, neighbor.id, {
        position: item.position,
      });
      const after = checklist.map((i) => i.title);
      after.splice(index, 1);
      after.splice(checklist.indexOf(neighbor), 0, item.title);
      await this.activity.log(ctx, {
        entityType: "task",
        entityId: taskId,
        action: "updated",
        entityLabel: task.title,
        changes: {
          checklistOrder: {
            before: checklist.map((i) => i.title),
            after,
          },
        },
      });
      return { changed: true };
    });
  }
}
