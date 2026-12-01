import { NotFoundError } from "@/domain/errors/domain-error";
import type { ClientRepository } from "@/domain/repositories/client-repository";
import type { MemberRepository } from "@/domain/repositories/member-repository";
import type { ProjectRepository } from "@/domain/repositories/project-repository";
import {
  projectVisibility,
  type RequestContext,
} from "../../context/request-context";
import {
  projectSlugSchema,
  type ClientOptionDto,
  type ProjectMemberOptionDto,
  type ProjectPageDto,
  type ProjectSlugInput,
} from "../../dto/project";
import { toProjectDetail } from "./project-helpers";

/**
 * Halaman project: info, alias, client, dan anggota project. Project yang tidak terlihat oleh
 * user dianggap tidak ada. Pilihan form (client, anggota) hanya untuk `project.manage`.
 */
export class GetProject {
  constructor(
    private readonly projects: ProjectRepository,
    private readonly clients: ClientRepository,
    private readonly members: MemberRepository,
  ) {}

  async execute(
    ctx: RequestContext,
    input: ProjectSlugInput,
  ): Promise<ProjectPageDto> {
    // Alamat dari URL yang rusak diperlakukan sama dengan project yang tidak ada.
    const parsed = projectSlugSchema.safeParse(input);
    if (!parsed.success) throw new NotFoundError("project", input.slug);
    const { workspaceId } = ctx;

    // Berurutan, bukan Promise.all (lihat catatan pooler Supabase di ListMembers).
    const project = await this.projects.findBySlug(
      workspaceId,
      parsed.data.slug,
      projectVisibility(ctx),
    );
    if (!project) throw new NotFoundError("project", parsed.data.slug);
    const aliases = await this.projects.listAliases(workspaceId, project.id);
    const members = await this.projects.listMembers(workspaceId, project.id);

    const canManage = ctx.can("project.manage");
    let memberOptions: ProjectMemberOptionDto[] = [];
    let clientOptions: ClientOptionDto[] = [];
    if (canManage) {
      const inProject = new Set(members.map((m) => m.userId));
      memberOptions = (await this.members.list(workspaceId))
        .filter((m) => m.status === "active" && !inProject.has(m.userId))
        .map((m) => ({ memberId: m.id, name: m.name, email: m.email }));
      clientOptions = (
        await this.clients.list(workspaceId, { status: "active" })
      ).map(({ id, code, name }) => ({ id, code, name }));
      // Client project ini tetap bisa dipilih walaupun sudah nonaktif.
      if (!clientOptions.some((c) => c.id === project.clientId)) {
        clientOptions.push({
          id: project.clientId,
          code: project.clientCode,
          name: project.clientName,
        });
      }
    }

    return {
      project: toProjectDetail(project, aliases),
      client: {
        id: project.clientId,
        code: project.clientCode,
        name: project.clientName,
        color: project.clientColor,
      },
      members,
      memberOptions,
      clientOptions,
      canManage,
    };
  }
}
