import { diffChanges } from "@/domain/entities/activity";
import { changeTaskStatus } from "@/domain/entities/task";
import type { TaskRepository } from "@/domain/repositories/task-repository";
import type { TaskStatus } from "@/domain/value-objects/task-status";
import type { RequestContext } from "../../context/request-context";
import {
  changeTaskStatusSchema,
  type ChangeTaskStatusInput,
} from "../../dto/task";
import type { ActivityLogger } from "../../ports/activity-logger";
import type { Clock } from "../../ports/clock";
import type { TransactionRunner } from "../../ports/transaction-runner";
import { findVisibleTask } from "./task-helpers";

export type ChangeTaskStatusResult = {
  title: string;
  from: TaskStatus;
  to: TaskStatus;
  /** False bila status memang sudah sama (tidak ditulis dan tidak dicatat). */
  changed: boolean;
};

/**
 * Pindah status tugas sesuai aturan transisi di domain; waktu mulai/selesai ikut diisi.
 * Log `status_changed` menyimpan status dan waktu sebelum/sesudah, dipakai laporan harian
 * dan tombol Urungkan (`UndoTaskStatusChange`).
 */
export class ChangeTaskStatus {
  constructor(
    private readonly tasks: TaskRepository,
    private readonly activity: ActivityLogger,
    private readonly tx: TransactionRunner,
    private readonly clock: Clock,
  ) {}

  async execute(
    ctx: RequestContext,
    input: ChangeTaskStatusInput,
  ): Promise<ChangeTaskStatusResult> {
    const { taskId, status } = changeTaskStatusSchema.parse(input);
    ctx.require("task.update");

    return this.tx.run(async () => {
      const task = await findVisibleTask(this.tasks, ctx, taskId);
      const result = { title: task.title, from: task.status, to: status };
      if (task.status === status) return { ...result, changed: false };

      const before = {
        status: task.status,
        startedAt: task.startedAt,
        completedAt: task.completedAt,
      };
      const after = changeTaskStatus(before, status, this.clock.now());
      await this.tasks.update(ctx.workspaceId, taskId, after);
      await this.activity.log(ctx, {
        entityType: "task",
        entityId: taskId,
        action: "status_changed",
        entityLabel: task.title,
        changes: diffChanges(before, after),
      });
      return { ...result, changed: true };
    });
  }
}
