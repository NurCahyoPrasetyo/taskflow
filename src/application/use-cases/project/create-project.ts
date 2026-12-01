import { diffChanges } from "@/domain/entities/activity";
import { projectSnapshot } from "@/domain/entities/project";
import { ConflictError, NotFoundError } from "@/domain/errors/domain-error";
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
import { assertAliasesAvailable } from "./project-helpers";

/**
 * Tambah project milik client di workspace aktif (onboarding, halaman Project, detail client).
 * Alamat yang diketik harus belum dipakai; kosong dibuat dari nama dan diberi angka bila bentrok.
 */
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
    const {
      slug: typedSlug,
      aliases: typedAliases,
      ...fields
    } = createProjectSchema.parse(input);
    const aliases = typedAliases.toSorted();
    ctx.require("project.manage");
    const { workspaceId } = ctx;

    return this.tx.run(async () => {
      // Client dari workspace lain atau yang dihapus dianggap tidak ada.
      const client = await this.clients.findById(workspaceId, fields.clientId);
      if (!client) throw new NotFoundError("client", fields.clientId);

      const isTaken = (slug: string) =>
        this.projects.isSlugTaken(workspaceId, slug);
      let slug = typedSlug;
      if (slug) {
        if (await isTaken(slug)) throw new ConflictError("project", "slug");
      } else {
        const base = slugify(fields.name, "project");
        slug = await findAvailable(
          (attempt) => slugCandidate(base, attempt),
          isTaken,
        );
      }
      await assertAliasesAvailable(this.projects, workspaceId, aliases);

      const project = await this.projects.create({
        ...fields,
        workspaceId,
        slug,
        createdBy: ctx.user.id,
      });
      await this.projects.replaceAliases(workspaceId, project.id, aliases);
      await this.activity.log(ctx, {
        entityType: "project",
        entityId: project.id,
        action: "created",
        entityLabel: project.name,
        changes: diffChanges({}, projectSnapshot(project, aliases)),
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
