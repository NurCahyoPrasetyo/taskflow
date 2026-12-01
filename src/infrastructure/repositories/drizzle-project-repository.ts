import { and, asc, eq, exists, isNull, type SQL } from "drizzle-orm";
import type {
  Project,
  ProjectListItem,
  ProjectVisibility,
} from "@/domain/entities/project";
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
};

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
    input: Omit<Project, "id"> & { createdBy: string },
  ): Promise<Project> {
    const [row] = await executor(this.db)
      .insert(project)
      .values(input)
      .returning(columns);
    return row!;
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
    return row ?? null;
  }

  async list(
    workspaceId: string,
    visibility: ProjectVisibility,
  ): Promise<ProjectListItem[]> {
    return executor(this.db)
      .select({ ...columns, clientName: client.name })
      .from(project)
      .innerJoin(client, eq(client.id, project.clientId))
      .where(this.visible(workspaceId, visibility))
      .orderBy(asc(project.name));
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
