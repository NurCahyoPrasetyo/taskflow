export const TASK_STATUSES = [
  "todo",
  "in_progress",
  "blocked",
  "done",
  "dropped",
] as const;

export type TaskStatus = (typeof TASK_STATUSES)[number];

export function isTaskStatus(value: string): value is TaskStatus {
  return (TASK_STATUSES as readonly string[]).includes(value);
}

/** Selesai atau Dibatalkan: tugas sudah ditutup dan tidak dihitung terlambat/tertunda. */
export function isClosedTaskStatus(status: TaskStatus): boolean {
  return status === "done" || status === "dropped";
}
