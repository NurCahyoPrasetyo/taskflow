import type { ClientRepository } from "@/domain/repositories/client-repository";
import type { ProjectRepository } from "@/domain/repositories/project-repository";
import {
  projectVisibility,
  type RequestContext,
} from "../../context/request-context";
import {
  listProjectsSchema,
  type ListProjectsInput,
  type ProjectListDto,
} from "../../dto/project";
import { toProjectListItem } from "./project-helpers";

/**
 * Daftar project di workspace aktif (bawaan: yang aktif saja). Tanpa `project.view_all`, hanya
 * project tempat user ditambahkan sebagai project member.
 */
export class ListProjects {
  constructor(
    private readonly projects: ProjectRepository,
    private readonly clients: ClientRepository,
  ) {}

  async execute(
    ctx: RequestContext,
    input: ListProjectsInput = {},
  ): Promise<ProjectListDto> {
    const filter = listProjectsSchema.parse(input);
    const visibility = projectVisibility(ctx);
    const canManage = ctx.can("project.manage");
    // Berurutan, bukan Promise.all (lihat catatan pooler Supabase di ListMembers).
    const projects = await this.projects.list(ctx.workspaceId, visibility, {
      search: filter.search,
      status: filter.status === "all" ? undefined : filter.status,
    });
    const clients = canManage
      ? await this.clients.list(ctx.workspaceId, { status: "active" })
      : [];
    return {
      viewAll: visibility.scope === "all",
      projects: projects.map(toProjectListItem),
      filter,
      canManage,
      clientOptions: clients.map(({ id, code, name }) => ({ id, code, name })),
    };
  }
}
