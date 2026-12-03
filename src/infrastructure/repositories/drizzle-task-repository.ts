import {
  and,
  asc,
  count,
  eq,
  exists,
  inArray,
  isNotNull,
  isNull,
  max,
  sql,
  type SQL,
} from "drizzle-orm";
import type { Label } from "@/domain/entities/label";
import type { ProjectVisibility } from "@/domain/entities/project";
import type {
  ChecklistItem,
  Task,
  TaskDetails,
  TaskFields,
  TaskListItem,
  TaskStatusState,
} from "@/domain/entities/task";
import type { TaskRepository } from "@/domain/repositories/task-repository";
import type { Priority } from "@/domain/value-objects/priority";
import type { TaskStatus } from "@/domain/value-objects/task-status";
import type { Database } from "../db/client";
import { executor } from "../db/drizzle-transaction-runner";
import {
  label,
  project,
  task,
  taskChecklistItem,
  taskLabel,
  user,
} from "../db/schema";
import { visibleProject } from "./visible-project";

const columns = {
  id: task.id,
  workspaceId: task.workspaceId,
  projectId: task.projectId,
  title: task.title,
  description: task.description,
  status: task.status,
  priority: task.priority,
  dueDate: task.dueDate,
  position: task.position,
  assigneeId: task.assigneeId,
  createdBy: task.createdBy,
  startedAt: task.startedAt,
  completedAt: task.completedAt,
  createdAt: task.createdAt,
};

const checklistColumns = {
  id: taskChecklistItem.id,
  taskId: taskChecklistItem.taskId,
  title: taskChecklistItem.title,
  isDone: taskChecklistItem.isDone,
  position: taskChecklistItem.position,
};

const labelColumns = {
  id: label.id,
  workspaceId: label.workspaceId,
  name: label.name,
  color: label.color,
};

// Nilai dijaga CHECK constraint task_status_check dan task_priority_check.
const toTask = <T extends { status: string; priority: number }>(row: T) => ({
  ...row,
  status: row.status as TaskStatus,
  priority: row.priority as Priority,
});

export class DrizzleTaskRepository implements TaskRepository {
  constructor(private readonly db: Database) {}

  /** Tugas di workspace (sudah/belum dihapus) yang project-nya terlihat oleh user. */
  private visible(
    workspaceId: string,
    id: string,
    visibility: ProjectVisibility,
    deleted: boolean,
  ): SQL | undefined {
    return and(
      eq(task.workspaceId, workspaceId),
      eq(task.id, id),
      deleted ? isNotNull(task.deletedAt) : isNull(task.deletedAt),
      visibleProject(this.db, workspaceId, visibility),
    );
  }

  /** Syarat tugas milik workspace, untuk tabel turunan tanpa `workspace_id`. */
  private ownedTask(workspaceId: string, taskId: string): SQL {
    return exists(
      executor(this.db)
        .select({ id: task.id })
        .from(task)
        .where(and(eq(task.id, taskId), eq(task.workspaceId, workspaceId))),
    );
  }

  async create(
    input: Partial<TaskFields> &
      Pick<TaskFields, "title"> & {
        workspaceId: string;
        projectId: string;
        position: number;
        createdBy: string;
      },
  ): Promise<Task> {
    const [row] = await executor(this.db)
      .insert(task)
      .values(input)
      .returning(columns);
    return toTask(row!);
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

  async findById(
    workspaceId: string,
    id: string,
    visibility: ProjectVisibility,
  ): Promise<TaskDetails | null> {
    const [row] = await executor(this.db)
      .select({
        ...columns,
        projectName: project.name,
        projectSlug: project.slug,
        assigneeName: user.name,
      })
      .from(task)
      .innerJoin(project, eq(project.id, task.projectId))
      .leftJoin(user, eq(user.id, task.assigneeId))
      .where(this.visible(workspaceId, id, visibility, false));
    return row ? toTask(row) : null;
  }

  async findDeletedById(
    workspaceId: string,
    id: string,
    visibility: ProjectVisibility,
  ): Promise<Task | null> {
    const [row] = await executor(this.db)
      .select(columns)
      .from(task)
      .innerJoin(project, eq(project.id, task.projectId))
      .where(this.visible(workspaceId, id, visibility, true));
    return row ? toTask(row) : null;
  }

  async listByProject(
    workspaceId: string,
    projectId: string,
  ): Promise<TaskListItem[]> {
    const rows = await executor(this.db)
      .select({ ...columns, assigneeName: user.name })
      .from(task)
      .leftJoin(user, eq(user.id, task.assigneeId))
      .where(
        and(
          eq(task.workspaceId, workspaceId),
          eq(task.projectId, projectId),
          isNull(task.deletedAt),
        ),
      )
      .orderBy(asc(task.position));
    if (rows.length === 0) return [];
    const ids = rows.map((row) => row.id);

    // Berurutan, bukan Promise.all (lihat catatan pooler Supabase di ListMembers).
    const labels = await executor(this.db)
      .select({ taskId: taskLabel.taskId, ...labelColumns })
      .from(taskLabel)
      .innerJoin(label, eq(label.id, taskLabel.labelId))
      .where(inArray(taskLabel.taskId, ids))
      .orderBy(asc(label.name));
    const checklist = await executor(this.db)
      .select({
        taskId: taskChecklistItem.taskId,
        total: count(),
        done: sql<number>`count(*) filter (where ${taskChecklistItem.isDone})::int`,
      })
      .from(taskChecklistItem)
      .where(inArray(taskChecklistItem.taskId, ids))
      .groupBy(taskChecklistItem.taskId);

    return rows.map((row) => {
      const progress = checklist.find((c) => c.taskId === row.id);
      return {
        ...toTask(row),
        labels: labels
          .filter((l) => l.taskId === row.id)
          .map(({ id, workspaceId, name, color }) => ({
            id,
            workspaceId,
            name,
            color,
          })),
        checklistTotal: progress?.total ?? 0,
        checklistDone: progress?.done ?? 0,
      };
    });
  }

  async update(
    workspaceId: string,
    id: string,
    changes: Partial<TaskFields & TaskStatusState>,
  ): Promise<void> {
    await executor(this.db)
      .update(task)
      .set(changes)
      .where(and(eq(task.workspaceId, workspaceId), eq(task.id, id)));
  }

  async softDelete(workspaceId: string, id: string): Promise<void> {
    await executor(this.db)
      .update(task)
      .set({ deletedAt: new Date() })
      .where(and(eq(task.workspaceId, workspaceId), eq(task.id, id)));
  }

  async restore(workspaceId: string, id: string): Promise<void> {
    await executor(this.db)
      .update(task)
      .set({ deletedAt: null })
      .where(and(eq(task.workspaceId, workspaceId), eq(task.id, id)));
  }

  async listLabels(workspaceId: string, taskId: string): Promise<Label[]> {
    return executor(this.db)
      .select(labelColumns)
      .from(taskLabel)
      .innerJoin(label, eq(label.id, taskLabel.labelId))
      .where(
        and(eq(taskLabel.taskId, taskId), eq(label.workspaceId, workspaceId)),
      )
      .orderBy(asc(label.name));
  }

  async replaceLabels(
    workspaceId: string,
    taskId: string,
    labelIds: readonly string[],
  ): Promise<void> {
    await executor(this.db)
      .delete(taskLabel)
      .where(
        and(eq(taskLabel.taskId, taskId), this.ownedTask(workspaceId, taskId)),
      );
    if (labelIds.length === 0) return;
    await executor(this.db)
      .insert(taskLabel)
      .values(labelIds.map((labelId) => ({ taskId, labelId })));
  }

  async listChecklist(
    workspaceId: string,
    taskId: string,
  ): Promise<ChecklistItem[]> {
    return executor(this.db)
      .select(checklistColumns)
      .from(taskChecklistItem)
      .where(
        and(
          eq(taskChecklistItem.taskId, taskId),
          this.ownedTask(workspaceId, taskId),
        ),
      )
      .orderBy(
        asc(taskChecklistItem.position),
        asc(taskChecklistItem.createdAt),
      );
  }

  async addChecklistItem(
    _workspaceId: string,
    input: Pick<ChecklistItem, "taskId" | "title" | "position">,
  ): Promise<ChecklistItem> {
    // Use case sudah memastikan tugasnya ada di workspace aktif.
    const [row] = await executor(this.db)
      .insert(taskChecklistItem)
      .values(input)
      .returning(checklistColumns);
    return row!;
  }

  async updateChecklistItem(
    workspaceId: string,
    taskId: string,
    id: string,
    changes: Partial<Pick<ChecklistItem, "title" | "isDone" | "position">>,
  ): Promise<void> {
    await executor(this.db)
      .update(taskChecklistItem)
      .set(changes)
      .where(
        and(
          eq(taskChecklistItem.id, id),
          eq(taskChecklistItem.taskId, taskId),
          this.ownedTask(workspaceId, taskId),
        ),
      );
  }

  async deleteChecklistItem(
    workspaceId: string,
    taskId: string,
    id: string,
  ): Promise<void> {
    await executor(this.db)
      .delete(taskChecklistItem)
      .where(
        and(
          eq(taskChecklistItem.id, id),
          eq(taskChecklistItem.taskId, taskId),
          this.ownedTask(workspaceId, taskId),
        ),
      );
  }
}
