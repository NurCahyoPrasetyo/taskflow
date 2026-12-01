import type { Priority } from "../value-objects/priority";
import type { TaskStatus } from "../value-objects/task-status";

export const TASK_TITLE_MAX_LENGTH = 200;

export type Task = {
  id: string;
  workspaceId: string;
  projectId: string;
  title: string;
  status: TaskStatus;
  priority: Priority;
  position: number;
  assigneeId: string | null;
};
