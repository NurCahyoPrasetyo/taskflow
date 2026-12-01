import type { ProjectRepository } from "@/domain/repositories/project-repository";
import type { RequestContext } from "../../context/request-context";
import { projectIdSchema, type ProjectIdInput } from "../../dto/project";
import type { ActivityLogger } from "../../ports/activity-logger";
import type { TransactionRunner } from "../../ports/transaction-runner";
import { findVisibleProject } from "./project-helpers";

/**
 * Hapus project (soft delete, bisa dipulihkan lewat `RestoreProject`). Alamat halaman, alias,
 * anggota, dan tugasnya tetap tersimpan selama dihapus.
 */
export class DeleteProject {
  constructor(
    private readonly projects: ProjectRepository,
    private readonly activity: ActivityLogger,
    private readonly tx: TransactionRunner,
  ) {}

  async execute(ctx: RequestContext, input: ProjectIdInput): Promise<void> {
    const { projectId } = projectIdSchema.parse(input);
    ctx.require("project.manage");

    await this.tx.run(async () => {
      const project = await findVisibleProject(this.projects, ctx, projectId);
      await this.projects.softDelete(ctx.workspaceId, projectId);
      await this.activity.log(ctx, {
        entityType: "project",
        entityId: projectId,
        action: "deleted",
        entityLabel: project.name,
      });
    });
  }
}
