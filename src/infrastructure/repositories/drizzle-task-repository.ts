import { and, eq, max } from "drizzle-orm";
import type { Task } from "@/domain/entities/task";
import type { TaskRepository } from "@/domain/repositories/task-repository";
import type { Priority } from "@/domain/value-objects/priority";
import type { TaskStatus } from "@/domain/value-objects/task-status";
import type { Database } from "../db/client";
import { executor } from "../db/drizzle-transaction-runner";
import { task } from "../db/schema";

export class DrizzleTaskRepository implements TaskRepository {
  constructor(private readonly db: Database) {}

  async create(
    input: Omit<Task, "id" | "status"> & { createdBy: string },
  ): Promise<Task> {
    const [row] = await executor(this.db).insert(task).values(input).returning({
      id: task.id,
      workspaceId: task.workspaceId,
      projectId: task.projectId,
      title: task.title,
      status: task.status,
      priority: task.priority,
      position: task.position,
      assigneeId: task.assigneeId,
    });
    return {
      ...row!,
      status: row!.status as TaskStatus,
      priority: row!.priority as Priority,
    };
  }

  async nextPosition(workspaceId: string, projectId: string): Promise<number> {
    const [row] = await executor(this.db)
      .select({ last: max(task.position) })
      .from(task)
      .where(
        and(eq(task.workspaceId, workspaceId), eq(task.projectId, projectId)),
      );
    return (row?.last ?? 0) + 1;
  }
}
