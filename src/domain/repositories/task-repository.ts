import type { Label } from "../entities/label";
import type { ProjectVisibility } from "../entities/project";
import type {
  ChecklistItem,
  Task,
  TaskDetails,
  TaskFields,
  TaskListItem,
  TaskStatusState,
} from "../entities/task";

export interface TaskRepository {
  create(
    input: Partial<TaskFields> &
      Pick<TaskFields, "title"> & {
        workspaceId: string;
        projectId: string;
        position: number;
        createdBy: string;
      },
  ): Promise<Task>;
  /** Posisi untuk task baru di urutan paling bawah project. */
  nextPosition(workspaceId: string, projectId: string): Promise<number>;
  /**
   * Tugas yang belum dihapus, di project yang belum dihapus dan terlihat oleh user; selain itu
   * dianggap tidak ada.
   */
  findById(
    workspaceId: string,
    id: string,
    visibility: ProjectVisibility,
  ): Promise<TaskDetails | null>;
  /** Tugas yang sudah dihapus (soft delete) dan project-nya terlihat oleh user. */
  findDeletedById(
    workspaceId: string,
    id: string,
    visibility: ProjectVisibility,
  ): Promise<Task | null>;
  /** Tugas belum dihapus di satu project, urut posisi. */
  listByProject(
    workspaceId: string,
    projectId: string,
  ): Promise<TaskListItem[]>;
  update(
    workspaceId: string,
    id: string,
    changes: Partial<TaskFields & TaskStatusState>,
  ): Promise<void>;
  softDelete(workspaceId: string, id: string): Promise<void>;
  restore(workspaceId: string, id: string): Promise<void>;

  /** Label tugas, urut nama. */
  listLabels(workspaceId: string, taskId: string): Promise<Label[]>;
  /** Ganti seluruh label tugas (label sudah dipastikan milik workspace). */
  replaceLabels(
    workspaceId: string,
    taskId: string,
    labelIds: readonly string[],
  ): Promise<void>;

  /** Checklist tugas, urut posisi. */
  listChecklist(workspaceId: string, taskId: string): Promise<ChecklistItem[]>;
  addChecklistItem(
    workspaceId: string,
    input: Pick<ChecklistItem, "taskId" | "title" | "position">,
  ): Promise<ChecklistItem>;
  updateChecklistItem(
    workspaceId: string,
    taskId: string,
    id: string,
    changes: Partial<Pick<ChecklistItem, "title" | "isDone" | "position">>,
  ): Promise<void>;
  deleteChecklistItem(
    workspaceId: string,
    taskId: string,
    id: string,
  ): Promise<void>;
}
