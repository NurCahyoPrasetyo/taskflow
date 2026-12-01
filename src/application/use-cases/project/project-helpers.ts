import type { Project, ProjectListItem } from "@/domain/entities/project";
import {
  NotFoundError,
  ProjectAliasTakenError,
} from "@/domain/errors/domain-error";
import type { ProjectRepository } from "@/domain/repositories/project-repository";
import {
  projectVisibility,
  type RequestContext,
} from "../../context/request-context";
import type { ProjectDetailDto, ProjectListItemDto } from "../../dto/project";

/** Project yang terlihat oleh user di workspace aktif; selain itu `NotFoundError`. */
export async function findVisibleProject(
  projects: ProjectRepository,
  ctx: RequestContext,
  projectId: string,
): Promise<Project> {
  const project = await projects.findById(
    ctx.workspaceId,
    projectId,
    projectVisibility(ctx),
  );
  if (!project) throw new NotFoundError("project", projectId);
  return project;
}

/** Tolak alias yang sudah dipakai project lain (huruf besar/kecil sudah disamakan). */
export async function assertAliasesAvailable(
  projects: ProjectRepository,
  workspaceId: string,
  aliases: readonly string[],
  exceptProjectId?: string,
): Promise<void> {
  if (aliases.length === 0) return;
  const [taken] = await projects.findTakenAliases(
    workspaceId,
    aliases,
    exceptProjectId,
  );
  if (taken) throw new ProjectAliasTakenError(taken);
}

export function toProjectDetail(
  project: Project,
  aliases: string[],
): ProjectDetailDto {
  return {
    id: project.id,
    clientId: project.clientId,
    name: project.name,
    slug: project.slug,
    description: project.description,
    color: project.color,
    repoUrl: project.repoUrl,
    stageUrl: project.stageUrl,
    prodUrl: project.prodUrl,
    status: project.status,
    aliases,
  };
}

export function toProjectListItem(item: ProjectListItem): ProjectListItemDto {
  return {
    id: item.id,
    name: item.name,
    slug: item.slug,
    status: item.status,
    color: item.color,
    clientId: item.clientId,
    clientName: item.clientName,
    clientCode: item.clientCode,
    clientColor: item.clientColor,
  };
}
