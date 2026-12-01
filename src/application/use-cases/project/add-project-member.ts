import { NotFoundError } from "@/domain/errors/domain-error";
import type { MemberRepository } from "@/domain/repositories/member-repository";
import type { ProjectRepository } from "@/domain/repositories/project-repository";
import type { RequestContext } from "../../context/request-context";
import {
  addProjectMemberSchema,
  type AddProjectMemberInput,
} from "../../dto/project";
import type { ActivityLogger } from "../../ports/activity-logger";
import type { TransactionRunner } from "../../ports/transaction-runner";
import { findVisibleProject } from "./project-helpers";

/**
 * Tambahkan anggota workspace yang aktif ke project. Anggota project tetap melihat project ini
 * walaupun role-nya tidak punya `project.view_all`.
 */
export class AddProjectMember {
  constructor(
    private readonly projects: ProjectRepository,
    private readonly members: MemberRepository,
    private readonly activity: ActivityLogger,
    private readonly tx: TransactionRunner,
  ) {}

  async execute(
    ctx: RequestContext,
    input: AddProjectMemberInput,
  ): Promise<{ changed: boolean; name: string }> {
    const { projectId, memberId } = addProjectMemberSchema.parse(input);
    ctx.require("project.manage");
    const { workspaceId } = ctx;

    return this.tx.run(async () => {
      const project = await findVisibleProject(this.projects, ctx, projectId);
      // Anggota workspace lain atau yang sudah nonaktif dianggap tidak ada.
      const member = await this.members.findById(workspaceId, memberId);
      if (!member || member.status !== "active") {
        throw new NotFoundError("member", memberId);
      }

      const added = await this.projects.addMember(
        workspaceId,
        projectId,
        member.userId,
      );
      if (!added) return { changed: false, name: member.name };
      await this.activity.log(ctx, {
        entityType: "project",
        entityId: projectId,
        action: "member_added",
        entityLabel: project.name,
        changes: { member: { before: null, after: member.name } },
      });
      return { changed: true, name: member.name };
    });
  }
}
