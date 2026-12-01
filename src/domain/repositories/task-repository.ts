import type { Task } from "../entities/task";

export interface TaskRepository {
  create(
    input: Omit<Task, "id" | "status"> & { createdBy: string },
  ): Promise<Task>;
  /** Posisi untuk task baru di urutan paling bawah project. */
  nextPosition(workspaceId: string, projectId: string): Promise<number>;
}
