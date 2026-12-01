import { and, eq, isNull } from "drizzle-orm";
import type { Project } from "@/domain/entities/project";
import type { ProjectRepository } from "@/domain/repositories/project-repository";
import type { Database } from "../db/client";
import { executor } from "../db/drizzle-transaction-runner";
import { project } from "../db/schema";

const columns = {
  id: project.id,
  workspaceId: project.workspaceId,
  clientId: project.clientId,
  name: project.name,
  slug: project.slug,
};

export class DrizzleProjectRepository implements ProjectRepository {
  constructor(private readonly db: Database) {}

  async create(
    input: Omit<Project, "id"> & { createdBy: string },
  ): Promise<Project> {
    const [row] = await executor(this.db)
      .insert(project)
      .values(input)
      .returning(columns);
    return row!;
  }

  async findById(workspaceId: string, id: string): Promise<Project | null> {
    const [row] = await executor(this.db)
      .select(columns)
      .from(project)
      .where(
        and(
          eq(project.workspaceId, workspaceId),
          eq(project.id, id),
          isNull(project.deletedAt),
        ),
      );
    return row ?? null;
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
