import { NotFoundError } from "@/domain/errors/domain-error";
import type { ProjectRepository } from "@/domain/repositories/project-repository";
import {
  projectVisibility,
  type RequestContext,
} from "../../context/request-context";
import { projectIdSchema, type ProjectIdInput } from "../../dto/project";
import type { ActivityLogger } from "../../ports/activity-logger";
import type { TransactionRunner } from "../../ports/transaction-runner";

/** Pulihkan project yang dihapus (tombol Urungkan). Alamat dan aliasnya tetap miliknya. */
export class RestoreProject {
  constructor(
    private readonly projects: ProjectRepository,
    private readonly activity: ActivityLogger,
    private readonly tx: TransactionRunner,
  ) {}

  async execute(ctx: RequestContext, input: ProjectIdInput): Promise<void> {
    const { projectId } = projectIdSchema.parse(input);
    ctx.require("project.manage");
    const { workspaceId } = ctx;

    await this.tx.run(async () => {
      const project = await this.projects.findDeletedById(
        workspaceId,
        projectId,
        projectVisibility(ctx),
      );
      if (!project) throw new NotFoundError("project", projectId);

      await this.projects.restore(workspaceId, projectId);
      await this.activity.log(ctx, {
        entityType: "project",
        entityId: projectId,
        action: "restored",
        entityLabel: project.name,
      });
    });
  }
}
