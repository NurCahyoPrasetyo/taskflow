import { NotFoundError } from "@/domain/errors/domain-error";
import type { ProjectRepository } from "@/domain/repositories/project-repository";
import type { RequestContext } from "../../context/request-context";
import {
  removeProjectMemberSchema,
  type RemoveProjectMemberInput,
} from "../../dto/project";
import type { ActivityLogger } from "../../ports/activity-logger";
import type { TransactionRunner } from "../../ports/transaction-runner";
import { findVisibleProject } from "./project-helpers";

/**
 * Keluarkan user dari project. Tanpa `project.view_all` ia langsung tidak bisa membuka project
 * ini lagi; tugas dan riwayatnya tetap ada.
 */
export class RemoveProjectMember {
  constructor(
    private readonly projects: ProjectRepository,
    private readonly activity: ActivityLogger,
    private readonly tx: TransactionRunner,
  ) {}

  async execute(
    ctx: RequestContext,
    input: RemoveProjectMemberInput,
  ): Promise<{ name: string }> {
    const { projectId, userId } = removeProjectMemberSchema.parse(input);
    ctx.require("project.manage");
    const { workspaceId } = ctx;

    return this.tx.run(async () => {
      const project = await findVisibleProject(this.projects, ctx, projectId);
      const member = (
        await this.projects.listMembers(workspaceId, projectId)
      ).find((m) => m.userId === userId);
      if (!member) throw new NotFoundError("member", userId);

      await this.projects.removeMember(workspaceId, projectId, userId);
      await this.activity.log(ctx, {
        entityType: "project",
        entityId: projectId,
        action: "member_removed",
        entityLabel: project.name,
        changes: { member: { before: member.name, after: null } },
      });
      return { name: member.name };
    });
  }
}
