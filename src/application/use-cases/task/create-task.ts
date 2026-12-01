import { diffChanges } from "@/domain/entities/activity";
import { NotFoundError } from "@/domain/errors/domain-error";
import type { ProjectRepository } from "@/domain/repositories/project-repository";
import type { TaskRepository } from "@/domain/repositories/task-repository";
import { DEFAULT_PRIORITY } from "@/domain/value-objects/priority";
import {
  projectVisibility,
  type RequestContext,
} from "../../context/request-context";
import {
  createTaskSchema,
  type CreateTaskInput,
  type TaskDto,
} from "../../dto/task";
import type { ActivityLogger } from "../../ports/activity-logger";
import type { TransactionRunner } from "../../ports/transaction-runner";

/**
 * Tambah tugas di project workspace aktif, ditugaskan ke pembuatnya. Prioritas, tenggat,
 * checklist, dan label menyusul di T-12.
 */
export class CreateTask {
  constructor(
    private readonly projects: ProjectRepository,
    private readonly tasks: TaskRepository,
    private readonly activity: ActivityLogger,
    private readonly tx: TransactionRunner,
  ) {}

  async execute(ctx: RequestContext, input: CreateTaskInput): Promise<TaskDto> {
    const data = createTaskSchema.parse(input);
    ctx.require("task.create");
    const { workspaceId } = ctx;

    return this.tx.run(async () => {
      // Project yang tidak boleh dilihat user dianggap tidak ada.
      const project = await this.projects.findById(
        workspaceId,
        data.projectId,
        projectVisibility(ctx),
      );
      if (!project) throw new NotFoundError("project", data.projectId);

      const task = await this.tasks.create({
        workspaceId,
        projectId: project.id,
        title: data.title,
        priority: DEFAULT_PRIORITY,
        position: await this.tasks.nextPosition(workspaceId, project.id),
        assigneeId: ctx.user.id,
        createdBy: ctx.user.id,
      });
      await this.activity.log(ctx, {
        entityType: "task",
        entityId: task.id,
        action: "created",
        entityLabel: task.title,
        changes: diffChanges(
          {},
          {
            projectId: task.projectId,
            title: task.title,
            status: task.status,
            priority: task.priority,
            assigneeId: task.assigneeId,
          },
        ),
      });
      return {
        id: task.id,
        projectId: task.projectId,
        title: task.title,
        status: task.status,
      };
    });
  }
}
