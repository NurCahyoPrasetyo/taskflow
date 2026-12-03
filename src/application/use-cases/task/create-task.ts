import { diffChanges } from "@/domain/entities/activity";
import { taskSnapshot } from "@/domain/entities/task";
import { NotFoundError } from "@/domain/errors/domain-error";
import type { LabelRepository } from "@/domain/repositories/label-repository";
import type { ProjectRepository } from "@/domain/repositories/project-repository";
import type { TaskRepository } from "@/domain/repositories/task-repository";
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
 * Tambah tugas di project workspace aktif, ditugaskan ke pembuatnya. Judul wajib; deskripsi,
 * prioritas (bawaan P2), tenggat, dan label (quick add) boleh diisi. Checklist diatur di
 * panel detail.
 */
export class CreateTask {
  constructor(
    private readonly projects: ProjectRepository,
    private readonly tasks: TaskRepository,
    private readonly labels: LabelRepository,
    private readonly activity: ActivityLogger,
    private readonly tx: TransactionRunner,
  ) {}

  async execute(ctx: RequestContext, input: CreateTaskInput): Promise<TaskDto> {
    const { projectId, labelIds, ...fields } = createTaskSchema.parse(input);
    ctx.require("task.create");
    const { workspaceId } = ctx;

    return this.tx.run(async () => {
      // Project yang tidak boleh dilihat user dianggap tidak ada.
      const project = await this.projects.findById(
        workspaceId,
        projectId,
        projectVisibility(ctx),
      );
      if (!project) throw new NotFoundError("project", projectId);
      const labels = await this.labels.findByIds(workspaceId, labelIds);
      if (labels.length !== labelIds.length) {
        throw new NotFoundError("label", labelIds.join(","));
      }

      const task = await this.tasks.create({
        ...fields,
        workspaceId,
        projectId: project.id,
        position: await this.tasks.nextPosition(workspaceId, project.id),
        assigneeId: ctx.user.id,
        createdBy: ctx.user.id,
      });
      if (labelIds.length > 0) {
        await this.tasks.replaceLabels(workspaceId, task.id, labelIds);
      }
      await this.activity.log(ctx, {
        entityType: "task",
        entityId: task.id,
        action: "created",
        entityLabel: task.title,
        changes: diffChanges(
          {},
          {
            projectId: task.projectId,
            status: task.status,
            ...taskSnapshot(
              task,
              labels.map((l) => l.name),
            ),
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
