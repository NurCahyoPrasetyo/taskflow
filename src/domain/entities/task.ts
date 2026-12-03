import { TaskStatusTransitionError } from "../errors/domain-error";
import { daysBetween, jakartaDate } from "../value-objects/calendar-date";
import type { Priority } from "../value-objects/priority";
import {
  isClosedTaskStatus,
  type TaskStatus,
} from "../value-objects/task-status";
import type { Label } from "./label";

export const TASK_TITLE_MAX_LENGTH = 200;
export const TASK_DESCRIPTION_MAX_LENGTH = 20_000;
export const CHECKLIST_ITEM_MAX_LENGTH = 200;
export const CHECKLIST_MAX_ITEMS = 100;
export const TASK_LABELS_MAX = 20;

/** Isian tugas yang bisa diubah pengguna; teks kosong disimpan sebagai null. */
export type TaskFields = {
  title: string;
  /** Markdown. */
  description: string | null;
  priority: Priority;
  /** Tenggat, tanggal kalender YYYY-MM-DD (tanpa jam). */
  dueDate: string | null;
  assigneeId: string | null;
};

/** Status beserta waktu yang ikut berubah otomatis saat status dipindah. */
export type TaskStatusState = {
  status: TaskStatus;
  /** Pertama kali dikerjakan; tetap terisi walaupun tugas kembali ke Belum mulai. */
  startedAt: Date | null;
  /** Kapan diselesaikan; kosong lagi bila tugas dibuka kembali. */
  completedAt: Date | null;
};

export type Task = TaskFields &
  TaskStatusState & {
    id: string;
    workspaceId: string;
    projectId: string;
    /** Urutan di project/board. */
    position: number;
    createdBy: string;
    createdAt: Date;
  };

/** Baris daftar tugas: nama penanggung jawab, label, dan progres checklist. */
export type TaskListItem = Task & {
  assigneeName: string | null;
  labels: Label[];
  checklistTotal: number;
  checklistDone: number;
};

/** Tugas beserta project-nya, untuk panel detail. */
export type TaskDetails = Task & {
  projectName: string;
  projectSlug: string;
  assigneeName: string | null;
};

export type ChecklistItem = {
  id: string;
  taskId: string;
  title: string;
  isDone: boolean;
  position: number;
};

/**
 * Pindah status yang diizinkan. Tugas yang ditutup (Selesai/Dibatalkan) harus dibuka lagi
 * (Belum mulai/Dikerjakan) sebelum bisa Tertahan, Dibatalkan, atau Selesai lagi.
 */
const NEXT_STATUSES: Record<TaskStatus, readonly TaskStatus[]> = {
  todo: ["in_progress", "blocked", "done", "dropped"],
  in_progress: ["todo", "blocked", "done", "dropped"],
  blocked: ["todo", "in_progress", "done", "dropped"],
  done: ["todo", "in_progress"],
  dropped: ["todo", "in_progress"],
};

export function allowedNextStatuses(from: TaskStatus): readonly TaskStatus[] {
  return NEXT_STATUSES[from];
}

export function canChangeTaskStatus(from: TaskStatus, to: TaskStatus): boolean {
  return NEXT_STATUSES[from].includes(to);
}

/**
 * Status baru beserta waktunya: masuk Dikerjakan/Selesai mengisi `startedAt` (sekali saja),
 * masuk Selesai mengisi `completedAt`, keluar dari Selesai mengosongkannya.
 */
export function changeTaskStatus(
  current: TaskStatusState,
  to: TaskStatus,
  now: Date,
): TaskStatusState {
  if (!canChangeTaskStatus(current.status, to)) {
    throw new TaskStatusTransitionError(current.status, to);
  }
  const starts = to === "in_progress" || to === "done";
  return {
    status: to,
    startedAt: current.startedAt ?? (starts ? now : null),
    completedAt: to === "done" ? now : null,
  };
}

/** Isian yang dicatat di log aktivitas; label berupa nama urut abjad (tanpa label = null). */
export function taskSnapshot(
  task: TaskFields,
  labelNames: readonly string[],
): Record<string, unknown> {
  return {
    title: task.title,
    description: task.description,
    priority: task.priority,
    dueDate: task.dueDate,
    assigneeId: task.assigneeId,
    labels: labelNames.length > 0 ? labelNames.toSorted() : null,
  };
}

export type TaskIndicators = {
  /** Hari lewat tenggat; null bila tidak terlambat. */
  overdueDays: number | null;
  /** Lama tertunda dalam hari; null bila tidak tertunda atau baru hari ini. */
  pendingDays: number | null;
};

/**
 * Penanda "terlambat X hari" dan "tertunda X hari" per tanggal `today` (YYYY-MM-DD, Jakarta).
 * Terlambat: belum ditutup dan tenggat sebelum hari ini. Tertunda: Tertahan, atau Belum mulai
 * padahal pernah dikerjakan; dihitung sejak pertama dikerjakan (atau dibuat bila belum pernah).
 */
export function taskIndicators(
  task: Pick<Task, "status" | "dueDate" | "startedAt" | "createdAt">,
  today: string,
): TaskIndicators {
  if (isClosedTaskStatus(task.status)) {
    return { overdueDays: null, pendingDays: null };
  }
  const late = task.dueDate ? daysBetween(task.dueDate, today) : 0;
  const pending =
    task.status === "blocked" || (task.status === "todo" && task.startedAt);
  const pendingDays = pending
    ? daysBetween(jakartaDate(task.startedAt ?? task.createdAt), today)
    : 0;
  return {
    overdueDays: late > 0 ? late : null,
    pendingDays: pendingDays > 0 ? pendingDays : null,
  };
}
