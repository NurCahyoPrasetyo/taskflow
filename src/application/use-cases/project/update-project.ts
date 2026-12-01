import { diffChanges } from "@/domain/entities/activity";
import { projectSnapshot } from "@/domain/entities/project";
import { ConflictError, NotFoundError } from "@/domain/errors/domain-error";
import type { ClientRepository } from "@/domain/repositories/client-repository";
import type { ProjectRepository } from "@/domain/repositories/project-repository";
import type { RequestContext } from "../../context/request-context";
import {
  updateProjectSchema,
  type ProjectDetailDto,
  type UpdateProjectInput,
} from "../../dto/project";
import type { ActivityLogger } from "../../ports/activity-logger";
import type { TransactionRunner } from "../../ports/transaction-runner";
import {
  assertAliasesAvailable,
  findVisibleProject,
  toProjectDetail,
} from "./project-helpers";

/**
 * Ubah isian project, termasuk client, alamat halaman, dan alias. Tanpa perubahan tidak ada
 * yang ditulis maupun dicatat.
 */
export class UpdateProject {
  constructor(
    private readonly clients: ClientRepository,
    private readonly projects: ProjectRepository,
    private readonly activity: ActivityLogger,
    private readonly tx: TransactionRunner,
  ) {}

  async execute(
    ctx: RequestContext,
    input: UpdateProjectInput,
  ): Promise<{ project: ProjectDetailDto; changed: boolean }> {
    const {
      projectId,
      aliases: typedAliases,
      ...fields
    } = updateProjectSchema.parse(input);
    const aliases = typedAliases.toSorted();
    ctx.require("project.manage");
    const { workspaceId } = ctx;

    return this.tx.run(async () => {
      const before = await findVisibleProject(this.projects, ctx, projectId);
      const beforeAliases = await this.projects.listAliases(
        workspaceId,
        projectId,
      );
      const after = { ...before, ...fields };
      const changes = diffChanges(
        projectSnapshot(before, beforeAliases),
        projectSnapshot(after, aliases),
      );
      if (Object.keys(changes).length === 0) {
        return {
          project: toProjectDetail(before, beforeAliases),
          changed: false,
        };
      }

      if (
        changes.clientId &&
        !(await this.clients.findById(workspaceId, fields.clientId))
      ) {
        throw new NotFoundError("client", fields.clientId);
      }
      if (
        changes.slug &&
        (await this.projects.isSlugTaken(workspaceId, fields.slug, projectId))
      ) {
        throw new ConflictError("project", "slug");
      }
      if (changes.aliases) {
        await assertAliasesAvailable(
          this.projects,
          workspaceId,
          aliases,
          projectId,
        );
        await this.projects.replaceAliases(workspaceId, projectId, aliases);
      }

      await this.projects.update(workspaceId, projectId, fields);
      await this.activity.log(ctx, {
        entityType: "project",
        entityId: projectId,
        action: "updated",
        entityLabel: after.name,
        changes,
      });
      return { project: toProjectDetail(after, aliases), changed: true };
    });
  }
}
