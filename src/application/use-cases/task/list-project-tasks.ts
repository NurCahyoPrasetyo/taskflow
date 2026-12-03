import type { TaskListItem } from "@/domain/entities/task";
import { NotFoundError } from "@/domain/errors/domain-error";
import type { ProjectRepository } from "@/domain/repositories/project-repository";
import type { TaskRepository } from "@/domain/repositories/task-repository";
import { jakartaDate } from "@/domain/value-objects/calendar-date";
import { isClosedTaskStatus } from "@/domain/value-objects/task-status";
import {
  projectVisibility,
  type RequestContext,
} from "../../context/request-context";
import {
  listProjectTasksSchema,
  type ListProjectTasksInput,
  type TaskListItemDto,
} from "../../dto/task";
import type { Clock } from "../../ports/clock";
import { toTaskListItem } from "./task-helpers";

/**
 * Tugas satu project untuk tab Daftar tugas: yang masih berjalan di atas (urut posisi), yang
 * sudah Selesai/Dibatalkan di bawah. Filter dan pencarian menyusul di T-15.
 */
export class ListProjectTasks {
  constructor(
    private readonly projects: ProjectRepository,
    private readonly tasks: TaskRepository,
    private readonly clock: Clock,
  ) {}

  async execute(
    ctx: RequestContext,
    input: ListProjectTasksInput,
  ): Promise<TaskListItemDto[]> {
    const { projectId } = listProjectTasksSchema.parse(input);
    const project = await this.projects.findById(
      ctx.workspaceId,
      projectId,
      projectVisibility(ctx),
    );
    if (!project) throw new NotFoundError("project", projectId);

    const today = jakartaDate(this.clock.now());
    const items = await this.tasks.listByProject(ctx.workspaceId, projectId);
    const closed = (item: TaskListItem) =>
      Number(isClosedTaskStatus(item.status));
    return items
      .toSorted((a, b) => closed(a) - closed(b) || a.position - b.position)
      .map((item) => toTaskListItem(item, today));
  }
}
