export const TASK_STATUSES = [
  "todo",
  "in_progress",
  "blocked",
  "done",
  "dropped",
] as const;

export type TaskStatus = (typeof TASK_STATUSES)[number];
