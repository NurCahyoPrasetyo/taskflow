import { CHECKLIST_MAX_ITEMS } from "@/domain/entities/task";
import { ChecklistFullError } from "@/domain/errors/domain-error";
import type { TaskRepository } from "@/domain/repositories/task-repository";
import type { RequestContext } from "../../context/request-context";
import {
  addChecklistItemSchema,
  type AddChecklistItemInput,
  type ChecklistItemDto,
} from "../../dto/task";
import type { ActivityLogger } from "../../ports/activity-logger";
import type { TransactionRunner } from "../../ports/transaction-runner";
import {
  checklistSnapshot,
  findVisibleTask,
  toChecklistItemDto,
} from "./task-helpers";

/** Tambah poin checklist di urutan paling bawah. */
export class AddChecklistItem {
  constructor(
    private readonly tasks: TaskRepository,
    private readonly activity: ActivityLogger,
    private readonly tx: TransactionRunner,
  ) {}

  async execute(
    ctx: RequestContext,
    input: AddChecklistItemInput,
  ): Promise<ChecklistItemDto> {
    const { taskId, title } = addChecklistItemSchema.parse(input);
    ctx.require("task.update");
    const { workspaceId } = ctx;

    return this.tx.run(async () => {
      const task = await findVisibleTask(this.tasks, ctx, taskId);
      const checklist = await this.tasks.listChecklist(workspaceId, taskId);
      if (checklist.length >= CHECKLIST_MAX_ITEMS) {
        throw new ChecklistFullError(CHECKLIST_MAX_ITEMS);
      }

      const item = await this.tasks.addChecklistItem(workspaceId, {
        taskId,
        title,
        position: Math.max(0, ...checklist.map((i) => i.position)) + 1,
      });
      await this.activity.log(ctx, {
        entityType: "task",
        entityId: taskId,
        action: "updated",
        entityLabel: task.title,
        changes: {
          checklistItem: { before: null, after: checklistSnapshot(item) },
        },
      });
      return toChecklistItemDto(item);
    });
  }
}
