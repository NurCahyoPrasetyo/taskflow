import { diffChanges, type ActivityChanges } from "@/domain/entities/activity";
import type { TaskStatusState } from "@/domain/entities/task";
import { UndoUnavailableError } from "@/domain/errors/domain-error";
import type { ActivityLogRepository } from "@/domain/repositories/activity-log-repository";
import type { TaskRepository } from "@/domain/repositories/task-repository";
import {
  isTaskStatus,
  type TaskStatus,
} from "@/domain/value-objects/task-status";
import type { RequestContext } from "../../context/request-context";
import { taskIdSchema, type TaskIdInput } from "../../dto/task";
import type { ActivityLogger } from "../../ports/activity-logger";
import type { TransactionRunner } from "../../ports/transaction-runner";
import { findVisibleTask } from "./task-helpers";

/** Nilai waktu dari log (ISO string atau null); field yang tidak tercatat = tidak berubah. */
function restoredTime(
  changes: ActivityChanges,
  field: "startedAt" | "completedAt",
  current: Date | null,
): Date | null {
  if (!(field in changes)) return current;
  const value = changes[field]!.before;
  return typeof value === "string" ? new Date(value) : null;
}

/**
 * Tombol Urungkan setelah pindah status: kembalikan status dan waktu mulai/selesai persis
 * seperti sebelum pindah status terakhir user ini. Ditolak bila status sudah diubah lagi.
 * Bukan transisi biasa, jadi aturan `changeTaskStatus` tidak berlaku (Selesai → Tertahan boleh).
 */
export class UndoTaskStatusChange {
  constructor(
    private readonly tasks: TaskRepository,
    private readonly logs: ActivityLogRepository,
    private readonly activity: ActivityLogger,
    private readonly tx: TransactionRunner,
  ) {}

  async execute(
    ctx: RequestContext,
    input: TaskIdInput,
  ): Promise<{ title: string; status: TaskStatus }> {
    const { taskId } = taskIdSchema.parse(input);
    ctx.require("task.update");

    return this.tx.run(async () => {
      const task = await findVisibleTask(this.tasks, ctx, taskId);
      const [last] = await this.logs.list(
        ctx.workspaceId,
        {
          entityType: "task",
          entityId: taskId,
          action: "status_changed",
          actorId: ctx.user.id,
        },
        { limit: 1, offset: 0 },
      );
      const status = last?.changes?.status;
      if (
        !last?.changes ||
        !status ||
        status.after !== task.status ||
        typeof status.before !== "string" ||
        !isTaskStatus(status.before)
      ) {
        throw new UndoUnavailableError();
      }

      const before: TaskStatusState = {
        status: task.status,
        startedAt: task.startedAt,
        completedAt: task.completedAt,
      };
      const after: TaskStatusState = {
        status: status.before,
        startedAt: restoredTime(last.changes, "startedAt", task.startedAt),
        completedAt: restoredTime(
          last.changes,
          "completedAt",
          task.completedAt,
        ),
      };
      await this.tasks.update(ctx.workspaceId, taskId, after);
      await this.activity.log(ctx, {
        entityType: "task",
        entityId: taskId,
        action: "status_changed",
        entityLabel: task.title,
        changes: diffChanges(before, after),
      });
      return { title: task.title, status: after.status };
    });
  }
}
