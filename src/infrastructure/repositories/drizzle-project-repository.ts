import { and, asc, eq, exists, isNull, type SQL } from "drizzle-orm";
import type {
  Project,
  ProjectListFilter,
  ProjectListItem,
  ProjectVisibility,
} from "@/domain/entities/project";
import type { ProjectStatus } from "@/domain/value-objects/project-status";
import type { ProjectRepository } from "@/domain/repositories/project-repository";
import type { Database } from "../db/client";
import { executor } from "../db/drizzle-transaction-runner";
import { client, project, projectMember } from "../db/schema";

const columns = {
  id: project.id,
  workspaceId: project.workspaceId,
  clientId: project.clientId,
  name: project.name,
  slug: project.slug,
  status: project.status,
};

// Nilai dijaga CHECK constraint project_status_check.
const withStatus = <T extends { status: string }>(row: T) => ({
  ...row,
  status: row.status as ProjectStatus,
});

export class DrizzleProjectRepository implements ProjectRepository {
  constructor(private readonly db: Database) {}

  /**
   * Syarat project terlihat: belum dihapus, di workspace ini, dan, tanpa `project.view_all`,
   * user tercatat sebagai project member.
   */
  private visible(
    workspaceId: string,
    visibility: ProjectVisibility,
  ): SQL | undefined {
    return and(
      eq(project.workspaceId, workspaceId),
      isNull(project.deletedAt),
      visibility.scope === "member"
        ? exists(
            executor(this.db)
              .select({ projectId: projectMember.projectId })
              .from(projectMember)
              .where(
                and(
                  eq(projectMember.projectId, project.id),
                  eq(projectMember.userId, visibility.userId),
                ),
              ),
          )
        : undefined,
    );
  }

  async create(
    input: Omit<Project, "id" | "status"> & { createdBy: string },
  ): Promise<Project> {
    const [row] = await executor(this.db)
      .insert(project)
      .values(input)
      .returning(columns);
    return withStatus(row!);
  }

  async findById(
    workspaceId: string,
    id: string,
    visibility: ProjectVisibility,
  ): Promise<Project | null> {
    const [row] = await executor(this.db)
      .select(columns)
      .from(project)
      .where(and(this.visible(workspaceId, visibility), eq(project.id, id)));
    return row ? withStatus(row) : null;
  }

  async list(
    workspaceId: string,
    visibility: ProjectVisibility,
    filter: ProjectListFilter = {},
  ): Promise<ProjectListItem[]> {
    const rows = await executor(this.db)
      .select({ ...columns, clientName: client.name })
      .from(project)
      .innerJoin(client, eq(client.id, project.clientId))
      .where(
        and(
          this.visible(workspaceId, visibility),
          filter.clientId ? eq(project.clientId, filter.clientId) : undefined,
        ),
      )
      .orderBy(asc(project.name));
    return rows.map(withStatus);
  }

  async isSlugTaken(workspaceId: string, slug: string): Promise<boolean> {
    const [row] = await executor(this.db)
      .select({ id: project.id })
      .from(project)
      .where(and(eq(project.workspaceId, workspaceId), eq(project.slug, slug)))
      .limit(1);
    return Boolean(row);
  }
}
