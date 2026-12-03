import type { Label } from "@/domain/entities/label";
import {
  allowedNextStatuses,
  taskIndicators,
  type ChecklistItem,
  type Task,
  type TaskDetails,
  type TaskListItem,
} from "@/domain/entities/task";
import { NotFoundError } from "@/domain/errors/domain-error";
import type { MemberRepository } from "@/domain/repositories/member-repository";
import type { TaskRepository } from "@/domain/repositories/task-repository";
import {
  projectVisibility,
  type RequestContext,
} from "../../context/request-context";
import type { LabelDto } from "../../dto/label";
import type {
  ChecklistItemDto,
  TaskDetailDto,
  TaskListItemDto,
} from "../../dto/task";

/** Tugas yang terlihat oleh user di workspace aktif; selain itu `NotFoundError`. */
export async function findVisibleTask(
  tasks: TaskRepository,
  ctx: RequestContext,
  taskId: string,
): Promise<TaskDetails> {
  const task = await tasks.findById(
    ctx.workspaceId,
    taskId,
    projectVisibility(ctx),
  );
  if (!task) throw new NotFoundError("task", taskId);
  return task;
}

/**
 * Hapus/pulihkan: tugas buatan sendiri cukup `task.update`, tugas buatan orang lain butuh
 * `task.delete_any`.
 */
export function deleteTaskPermission(
  ctx: RequestContext,
  task: Pick<Task, "createdBy">,
): "task.update" | "task.delete_any" {
  return task.createdBy === ctx.user.id ? "task.update" : "task.delete_any";
}

/** Penanggung jawab harus anggota aktif workspace. */
export async function assertAssignable(
  members: MemberRepository,
  workspaceId: string,
  userId: string | null,
): Promise<void> {
  if (!userId) return;
  const member = await members.findByUserId(workspaceId, userId);
  if (member?.status !== "active") throw new NotFoundError("member", userId);
}

export const toLabelDto = ({ id, name, color }: Label): LabelDto => ({
  id,
  name,
  color,
});

export const toChecklistItemDto = ({
  id,
  title,
  isDone,
}: ChecklistItem): ChecklistItemDto => ({ id, title, isDone });

export function toTaskListItem(
  item: TaskListItem,
  today: string,
): TaskListItemDto {
  return {
    id: item.id,
    title: item.title,
    status: item.status,
    priority: item.priority,
    dueDate: item.dueDate,
    assigneeName: item.assigneeName,
    labels: item.labels.map(toLabelDto),
    checklistTotal: item.checklistTotal,
    checklistDone: item.checklistDone,
    indicators: taskIndicators(item, today),
  };
}

export function toTaskDetail(
  task: TaskDetails,
  labels: Label[],
  checklist: ChecklistItem[],
  today: string,
): TaskDetailDto {
  return {
    id: task.id,
    projectId: task.projectId,
    projectName: task.projectName,
    projectSlug: task.projectSlug,
    title: task.title,
    description: task.description,
    status: task.status,
    nextStatuses: [...allowedNextStatuses(task.status)],
    priority: task.priority,
    dueDate: task.dueDate,
    assigneeId: task.assigneeId,
    assigneeName: task.assigneeName,
    labels: labels.map(toLabelDto),
    checklist: checklist.map(toChecklistItemDto),
    indicators: taskIndicators(task, today),
    createdAt: task.createdAt.toISOString(),
    startedAt: task.startedAt?.toISOString() ?? null,
    completedAt: task.completedAt?.toISOString() ?? null,
  };
}

/** Satu poin checklist di log (`changes.checklistItem`); kalimatnya dibuat `activitySummary`. */
export function checklistSnapshot(
  item: Pick<ChecklistItem, "title" | "isDone"> | null,
): { title: string; done: boolean } | null {
  return item ? { title: item.title, done: item.isDone } : null;
}

/** Poin checklist milik tugas ini; selain itu `NotFoundError`. */
export async function findChecklistItem(
  tasks: TaskRepository,
  workspaceId: string,
  taskId: string,
  itemId: string,
): Promise<{ item: ChecklistItem; checklist: ChecklistItem[] }> {
  const checklist = await tasks.listChecklist(workspaceId, taskId);
  const item = checklist.find((i) => i.id === itemId);
  if (!item) throw new NotFoundError("checklist", itemId);
  return { item, checklist };
}
