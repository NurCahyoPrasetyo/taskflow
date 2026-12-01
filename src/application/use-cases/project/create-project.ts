import { diffChanges } from "@/domain/entities/activity";
import { NotFoundError } from "@/domain/errors/domain-error";
import type { ClientRepository } from "@/domain/repositories/client-repository";
import type { ProjectRepository } from "@/domain/repositories/project-repository";
import { slugCandidate, slugify } from "@/domain/value-objects/slug";
import type { RequestContext } from "../../context/request-context";
import {
  createProjectSchema,
  type CreateProjectInput,
  type ProjectDto,
} from "../../dto/project";
import type { ActivityLogger } from "../../ports/activity-logger";
import type { TransactionRunner } from "../../ports/transaction-runner";
import { findAvailable } from "../shared/find-available";

/** Tambah project milik client di workspace aktif. Halaman Project lengkap di T-11. */
export class CreateProject {
  constructor(
    private readonly clients: ClientRepository,
    private readonly projects: ProjectRepository,
    private readonly activity: ActivityLogger,
    private readonly tx: TransactionRunner,
  ) {}

  async execute(
    ctx: RequestContext,
    input: CreateProjectInput,
  ): Promise<ProjectDto> {
    const data = createProjectSchema.parse(input);
    ctx.require("project.manage");
    const { workspaceId } = ctx;

    return this.tx.run(async () => {
      // Client dari workspace lain dianggap tidak ada.
      const client = await this.clients.findById(workspaceId, data.clientId);
      if (!client) throw new NotFoundError("client", data.clientId);

      const base = slugify(data.name, "project");
      const slug = await findAvailable(
        (attempt) => slugCandidate(base, attempt),
        (value) => this.projects.isSlugTaken(workspaceId, value),
      );
      const project = await this.projects.create({
        workspaceId,
        clientId: client.id,
        name: data.name,
        slug,
        createdBy: ctx.user.id,
      });
      await this.activity.log(ctx, {
        entityType: "project",
        entityId: project.id,
        action: "created",
        entityLabel: project.name,
        changes: diffChanges(
          {},
          {
            clientId: project.clientId,
            name: project.name,
            slug: project.slug,
          },
        ),
      });
      return {
        id: project.id,
        clientId: project.clientId,
        name: project.name,
        slug: project.slug,
      };
    });
  }
}
