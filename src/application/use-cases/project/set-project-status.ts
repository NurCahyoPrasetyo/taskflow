import type { ProjectRepository } from "@/domain/repositories/project-repository";
import type { RequestContext } from "../../context/request-context";
import {
  setProjectStatusSchema,
  type SetProjectStatusInput,
} from "../../dto/project";
import type { ActivityLogger } from "../../ports/activity-logger";
import type { TransactionRunner } from "../../ports/transaction-runner";
import { findVisibleProject } from "./project-helpers";

/**
 * Arsipkan project yang sudah selesai, atau aktifkan lagi. Project arsip tetap bisa dibuka
 * dan tidak menghalangi client dihapus.
 */
export class SetProjectStatus {
  constructor(
    private readonly projects: ProjectRepository,
    private readonly activity: ActivityLogger,
    private readonly tx: TransactionRunner,
  ) {}

  async execute(
    ctx: RequestContext,
    input: SetProjectStatusInput,
  ): Promise<{ changed: boolean }> {
    const { projectId, status } = setProjectStatusSchema.parse(input);
    ctx.require("project.manage");

    return this.tx.run(async () => {
      const project = await findVisibleProject(this.projects, ctx, projectId);
      if (project.status === status) return { changed: false };

      await this.projects.update(ctx.workspaceId, projectId, { status });
      await this.activity.log(ctx, {
        entityType: "project",
        entityId: projectId,
        action: status === "archived" ? "archived" : "activated",
        entityLabel: project.name,
        changes: { status: { before: project.status, after: status } },
      });
      return { changed: true };
    });
  }
}
