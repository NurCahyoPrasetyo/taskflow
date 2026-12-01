import { NotFoundError } from "@/domain/errors/domain-error";
import type { ClientRepository } from "@/domain/repositories/client-repository";
import type { ProjectRepository } from "@/domain/repositories/project-repository";
import {
  projectVisibility,
  type RequestContext,
} from "../../context/request-context";
import {
  clientIdSchema,
  type ClientIdInput,
  type ClientPageDto,
} from "../../dto/client";
import { toClientDetail } from "./to-client-dto";

/**
 * Detail client beserta project-nya. Daftar project mengikuti visibilitas yang sama dengan
 * halaman Project. Riwayat dibaca terpisah lewat `GetEntityHistory`.
 */
export class GetClient {
  constructor(
    private readonly clients: ClientRepository,
    private readonly projects: ProjectRepository,
  ) {}

  async execute(
    ctx: RequestContext,
    input: ClientIdInput,
  ): Promise<ClientPageDto> {
    // Id dari URL yang rusak diperlakukan sama dengan client yang tidak ada.
    const parsed = clientIdSchema.safeParse(input);
    if (!parsed.success) throw new NotFoundError("client", input.clientId);
    const { clientId } = parsed.data;
    // Berurutan, bukan Promise.all (lihat catatan pooler Supabase di ListMembers).
    const client = await this.clients.findById(ctx.workspaceId, clientId);
    if (!client) throw new NotFoundError("client", clientId);

    const visibility = projectVisibility(ctx);
    const projects = await this.projects.list(ctx.workspaceId, visibility, {
      clientId,
    });
    return {
      client: toClientDetail(client),
      projects: projects.map(({ id, name, slug, status }) => ({
        id,
        name,
        slug,
        status,
      })),
      viewAllProjects: visibility.scope === "all",
      canManage: ctx.can("client.manage"),
      canManageProjects: ctx.can("project.manage"),
    };
  }
}
