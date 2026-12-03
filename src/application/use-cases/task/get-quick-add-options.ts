import type { LabelRepository } from "@/domain/repositories/label-repository";
import type { ProjectRepository } from "@/domain/repositories/project-repository";
import {
  projectVisibility,
  type RequestContext,
} from "../../context/request-context";
import type {
  QuickAddOptionsDto,
  QuickAddProjectDto,
} from "../../dto/quick-add";
import { toLabelDto } from "./task-helpers";

/** Project aktif yang terlihat oleh user, beserta aliasnya, untuk dikenali quick add. */
export async function listQuickAddProjects(
  projects: ProjectRepository,
  ctx: RequestContext,
): Promise<QuickAddProjectDto[]> {
  const { workspaceId } = ctx;
  const list = await projects.list(workspaceId, projectVisibility(ctx), {
    status: "active",
  });
  const aliases = await projects.listWorkspaceAliases(workspaceId);
  return list.map((p) => ({
    id: p.id,
    name: p.name,
    slug: p.slug,
    color: p.color,
    clientCode: p.clientCode,
    clientColor: p.clientColor,
    aliases: aliases.filter((a) => a.projectId === p.id).map((a) => a.alias),
  }));
}

/** Data pratinjau quick add: project tujuan dan label. Tanpa `task.create` semuanya kosong. */
export class GetQuickAddOptions {
  constructor(
    private readonly projects: ProjectRepository,
    private readonly labels: LabelRepository,
  ) {}

  async execute(ctx: RequestContext): Promise<QuickAddOptionsDto> {
    if (!ctx.can("task.create")) {
      return {
        canCreate: false,
        projects: [],
        labels: [],
        canCreateLabels: false,
      };
    }
    // Berurutan, bukan Promise.all: lihat catatan pooler di ListMembers.
    const projects = await listQuickAddProjects(this.projects, ctx);
    const labels = await this.labels.list(ctx.workspaceId);
    return {
      canCreate: true,
      projects,
      labels: labels.map(toLabelDto),
      canCreateLabels: ctx.can("workspace.manage"),
    };
  }
}
