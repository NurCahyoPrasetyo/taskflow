import { and, asc, count, eq, inArray, isNull, ne, sql } from "drizzle-orm";
import type { Label, LabelWithUsage } from "@/domain/entities/label";
import type { LabelRepository } from "@/domain/repositories/label-repository";
import type { Database } from "../db/client";
import { executor } from "../db/drizzle-transaction-runner";
import { label, task, taskLabel } from "../db/schema";

const columns = {
  id: label.id,
  workspaceId: label.workspaceId,
  name: label.name,
  color: label.color,
};

export class DrizzleLabelRepository implements LabelRepository {
  constructor(private readonly db: Database) {}

  async list(workspaceId: string): Promise<LabelWithUsage[]> {
    const usage = executor(this.db)
      .select({ labelId: taskLabel.labelId, total: count().as("total") })
      .from(taskLabel)
      .innerJoin(task, eq(task.id, taskLabel.taskId))
      .where(and(eq(task.workspaceId, workspaceId), isNull(task.deletedAt)))
      .groupBy(taskLabel.labelId)
      .as("usage");
    return executor(this.db)
      .select({
        ...columns,
        taskCount: sql<number>`coalesce(${usage.total}, 0)::int`,
      })
      .from(label)
      .leftJoin(usage, eq(usage.labelId, label.id))
      .where(eq(label.workspaceId, workspaceId))
      .orderBy(asc(sql`lower(${label.name})`));
  }

  async findById(workspaceId: string, id: string): Promise<Label | null> {
    const [row] = await executor(this.db)
      .select(columns)
      .from(label)
      .where(and(eq(label.workspaceId, workspaceId), eq(label.id, id)));
    return row ?? null;
  }

  async findByIds(
    workspaceId: string,
    ids: readonly string[],
  ): Promise<Label[]> {
    if (ids.length === 0) return [];
    return executor(this.db)
      .select(columns)
      .from(label)
      .where(
        and(eq(label.workspaceId, workspaceId), inArray(label.id, [...ids])),
      )
      .orderBy(asc(label.name));
  }

  async isNameTaken(
    workspaceId: string,
    name: string,
    exceptId?: string,
  ): Promise<boolean> {
    const [row] = await executor(this.db)
      .select({ id: label.id })
      .from(label)
      .where(
        and(
          eq(label.workspaceId, workspaceId),
          sql`lower(${label.name}) = ${name.trim().toLowerCase()}`,
          exceptId ? ne(label.id, exceptId) : undefined,
        ),
      )
      .limit(1);
    return Boolean(row);
  }

  async create(input: Omit<Label, "id">): Promise<Label> {
    const [row] = await executor(this.db)
      .insert(label)
      .values(input)
      .returning(columns);
    return row!;
  }

  async update(
    workspaceId: string,
    id: string,
    changes: Partial<Pick<Label, "name" | "color">>,
  ): Promise<void> {
    await executor(this.db)
      .update(label)
      .set(changes)
      .where(and(eq(label.workspaceId, workspaceId), eq(label.id, id)));
  }

  async delete(workspaceId: string, id: string): Promise<void> {
    // task_label ikut terhapus lewat FK cascade.
    await executor(this.db)
      .delete(label)
      .where(and(eq(label.workspaceId, workspaceId), eq(label.id, id)));
  }
}
