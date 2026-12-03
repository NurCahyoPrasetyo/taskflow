import { sameLabelName } from "@/domain/entities/label";
import {
  NotFoundError,
  QuickAddProjectRequiredError,
} from "@/domain/errors/domain-error";
import type { LabelRepository } from "@/domain/repositories/label-repository";
import type { ProjectRepository } from "@/domain/repositories/project-repository";
import { jakartaDate } from "@/domain/value-objects/calendar-date";
import { parseQuickAdd, quickAddTitle } from "@/domain/value-objects/quick-add";
import type { RequestContext } from "../../context/request-context";
import {
  quickAddTaskSchema,
  type QuickAddResultDto,
  type QuickAddTaskInput,
} from "../../dto/quick-add";
import type { Clock } from "../../ports/clock";
import type { TransactionRunner } from "../../ports/transaction-runner";
import type { CreateLabel } from "../label/create-label";
import type { CreateTask } from "./create-task";
import { listQuickAddProjects } from "./get-quick-add-options";

/**
 * Tambah tugas dari satu baris teks (`bsc fix pdf !p1 #bug @besok`). Teks dibaca ulang di
 * server dengan aturan yang sama seperti pratinjau. Project dari `projectId` (pilihan
 * pengguna) atau dari kata di depan; tanpa keduanya → `QuickAddProjectRequiredError`.
 * Label yang belum ada dibuat bila user boleh mengelola workspace, selain itu dilewati.
 * Permission dan log dicek oleh `CreateTask` dan `CreateLabel`, dalam satu transaksi.
 */
export class QuickAddTask {
  constructor(
    private readonly projects: ProjectRepository,
    private readonly labels: LabelRepository,
    private readonly createTask: CreateTask,
    private readonly createLabel: CreateLabel,
    private readonly clock: Clock,
    private readonly tx: TransactionRunner,
  ) {}

  async execute(
    ctx: RequestContext,
    input: QuickAddTaskInput,
  ): Promise<QuickAddResultDto> {
    const data = quickAddTaskSchema.parse(input);
    ctx.require("task.create");

    return this.tx.run(async () => {
      const projects = await listQuickAddProjects(this.projects, ctx);
      const quickAdd = parseQuickAdd(data.text, {
        today: jakartaDate(this.clock.now()),
        projects,
      });

      const projectId =
        data.projectId ??
        (quickAdd.projectIds.length === 1 ? quickAdd.projectIds[0]! : null);
      if (!projectId) {
        throw new QuickAddProjectRequiredError(quickAdd.projectIds.length);
      }
      // Project arsip atau tidak terlihat tidak bisa dituju.
      const project = projects.find((p) => p.id === projectId);
      if (!project) throw new NotFoundError("project", projectId);

      const existing = await this.labels.list(ctx.workspaceId);
      const labelIds: string[] = [];
      const createdLabels: string[] = [];
      const skippedLabels: string[] = [];
      for (const name of quickAdd.labels) {
        const label = existing.find((l) => sameLabelName(l.name, name));
        if (label) {
          labelIds.push(label.id);
        } else if (ctx.can("workspace.manage")) {
          const created = await this.createLabel.execute(ctx, { name });
          labelIds.push(created.id);
          createdLabels.push(created.name);
        } else {
          skippedLabels.push(name);
        }
      }

      const task = await this.createTask.execute(ctx, {
        projectId,
        title: quickAddTitle(quickAdd, projectId),
        priority: quickAdd.priority ?? undefined,
        dueDate: quickAdd.dueDate ?? undefined,
        labelIds,
      });
      return {
        task,
        projectName: project.name,
        projectSlug: project.slug,
        createdLabels,
        skippedLabels,
      };
    });
  }
}
