import type { ProjectRepository } from "@/domain/repositories/project-repository";
import {
  projectVisibility,
  type RequestContext,
} from "../../context/request-context";
import type { ProjectListDto } from "../../dto/project";

/**
 * Daftar project di workspace aktif. Tanpa `project.view_all`, hanya project tempat user
 * ditambahkan sebagai project member. Halaman Project lengkap di T-11.
 */
export class ListProjects {
  constructor(private readonly projects: ProjectRepository) {}

  async execute(ctx: RequestContext): Promise<ProjectListDto> {
    const visibility = projectVisibility(ctx);
    const projects = await this.projects.list(ctx.workspaceId, visibility);
    return {
      viewAll: visibility.scope === "all",
      projects: projects.map(({ id, name, slug, clientName }) => ({
        id,
        name,
        slug,
        clientName,
      })),
    };
  }
}
