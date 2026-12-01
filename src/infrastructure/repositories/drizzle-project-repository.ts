import {
  and,
  asc,
  eq,
  exists,
  ilike,
  inArray,
  isNotNull,
  isNull,
  ne,
  or,
  type SQL,
} from "drizzle-orm";
import type {
  Project,
  ProjectFields,
  ProjectListFilter,
  ProjectListItem,
  ProjectMember,
  ProjectVisibility,
} from "@/domain/entities/project";
import type { ProjectStatus } from "@/domain/value-objects/project-status";
import type { ProjectRepository } from "@/domain/repositories/project-repository";
import type { Database } from "../db/client";
import { executor } from "../db/drizzle-transaction-runner";
import {
  client,
  project,
  projectAlias,
  projectMember,
  user,
} from "../db/schema";
import { likePattern } from "./like-pattern";

const columns = {
  id: project.id,
  workspaceId: project.workspaceId,
  clientId: project.clientId,
  name: project.name,
  slug: project.slug,
  description: project.description,
  color: project.color,
  repoUrl: project.repoUrl,
  stageUrl: project.stageUrl,
  prodUrl: project.prodUrl,
  status: project.status,
};

const listColumns = {
  ...columns,
  clientName: client.name,
  clientCode: client.code,
  clientColor: client.color,
};

// Nilai dijaga CHECK constraint project_status_check.
const withStatus = <T extends { status: string }>(row: T) => ({
  ...row,
  status: row.status as ProjectStatus,
});

export class DrizzleProjectRepository implements ProjectRepository {
  constructor(private readonly db: Database) {}

  /**
   * Syarat project terlihat: di workspace ini, belum dihapus (atau sudah, bila `deleted`), dan,
   * tanpa `project.view_all`, user tercatat sebagai project member.
   */
  private visible(
    workspaceId: string,
    visibility: ProjectVisibility,
    deleted = false,
  ): SQL | undefined {
    return and(
      eq(project.workspaceId, workspaceId),
      deleted ? isNotNull(project.deletedAt) : isNull(project.deletedAt),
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

  /** Cocok dengan nama, alamat, atau salah satu alias project. */
  private matches(search: string): SQL | undefined {
    const pattern = likePattern(search);
    return or(
      ilike(project.name, pattern),
      ilike(project.slug, pattern),
      exists(
        executor(this.db)
          .select({ id: projectAlias.id })
          .from(projectAlias)
          .where(
            and(
              eq(projectAlias.projectId, project.id),
              ilike(projectAlias.alias, pattern),
            ),
          ),
      ),
    );
  }

  async create(
    input: Partial<ProjectFields> &
      Pick<ProjectFields, "clientId" | "name" | "slug"> & {
        workspaceId: string;
        createdBy: string;
      },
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

  async findBySlug(
    workspaceId: string,
    slug: string,
    visibility: ProjectVisibility,
  ): Promise<ProjectListItem | null> {
    const [row] = await executor(this.db)
      .select(listColumns)
      .from(project)
      .innerJoin(client, eq(client.id, project.clientId))
      .where(
        and(this.visible(workspaceId, visibility), eq(project.slug, slug)),
      );
    return row ? withStatus(row) : null;
  }

  async findDeletedById(
    workspaceId: string,
    id: string,
    visibility: ProjectVisibility,
  ): Promise<Project | null> {
    const [row] = await executor(this.db)
      .select(columns)
      .from(project)
      .where(
        and(this.visible(workspaceId, visibility, true), eq(project.id, id)),
      );
    return row ? withStatus(row) : null;
  }

  async list(
    workspaceId: string,
    visibility: ProjectVisibility,
    filter: ProjectListFilter = {},
  ): Promise<ProjectListItem[]> {
    const search = filter.search?.trim();
    const rows = await executor(this.db)
      .select(listColumns)
      .from(project)
      .innerJoin(client, eq(client.id, project.clientId))
      .where(
        and(
          this.visible(workspaceId, visibility),
          filter.clientId ? eq(project.clientId, filter.clientId) : undefined,
          filter.status ? eq(project.status, filter.status) : undefined,
          search ? this.matches(search) : undefined,
        ),
      )
      .orderBy(asc(project.name));
    return rows.map(withStatus);
  }

  async isSlugTaken(
    workspaceId: string,
    slug: string,
    exceptId?: string,
  ): Promise<boolean> {
    const [row] = await executor(this.db)
      .select({ id: project.id })
      .from(project)
      .where(
        and(
          eq(project.workspaceId, workspaceId),
          eq(project.slug, slug),
          exceptId ? ne(project.id, exceptId) : undefined,
        ),
      )
      .limit(1);
    return Boolean(row);
  }

  async update(
    workspaceId: string,
    id: string,
    changes: Partial<ProjectFields & { status: ProjectStatus }>,
  ): Promise<void> {
    await executor(this.db)
      .update(project)
      .set(changes)
      .where(and(eq(project.workspaceId, workspaceId), eq(project.id, id)));
  }

  async softDelete(workspaceId: string, id: string): Promise<void> {
    await executor(this.db)
      .update(project)
      .set({ deletedAt: new Date() })
      .where(and(eq(project.workspaceId, workspaceId), eq(project.id, id)));
  }

  async restore(workspaceId: string, id: string): Promise<void> {
    await executor(this.db)
      .update(project)
      .set({ deletedAt: null })
      .where(and(eq(project.workspaceId, workspaceId), eq(project.id, id)));
  }

  async listAliases(workspaceId: string, projectId: string): Promise<string[]> {
    const rows = await executor(this.db)
      .select({ alias: projectAlias.alias })
      .from(projectAlias)
      .where(
        and(
          eq(projectAlias.workspaceId, workspaceId),
          eq(projectAlias.projectId, projectId),
        ),
      )
      .orderBy(asc(projectAlias.alias));
    return rows.map((row) => row.alias);
  }

  async findTakenAliases(
    workspaceId: string,
    aliases: readonly string[],
    exceptProjectId?: string,
  ): Promise<string[]> {
    if (aliases.length === 0) return [];
    const rows = await executor(this.db)
      .select({ alias: projectAlias.alias })
      .from(projectAlias)
      .where(
        and(
          eq(projectAlias.workspaceId, workspaceId),
          inArray(projectAlias.alias, [...aliases]),
          exceptProjectId
            ? ne(projectAlias.projectId, exceptProjectId)
            : undefined,
        ),
      )
      .orderBy(asc(projectAlias.alias));
    return rows.map((row) => row.alias);
  }

  async replaceAliases(
    workspaceId: string,
    projectId: string,
    aliases: readonly string[],
  ): Promise<void> {
    await executor(this.db)
      .delete(projectAlias)
      .where(
        and(
          eq(projectAlias.workspaceId, workspaceId),
          eq(projectAlias.projectId, projectId),
        ),
      );
    if (aliases.length === 0) return;
    await executor(this.db)
      .insert(projectAlias)
      .values(aliases.map((alias) => ({ workspaceId, projectId, alias })));
  }

  // project_member tidak punya workspace_id; use case sudah memastikan project ada di
  // workspace aktif sebelum memanggil method anggota project.

  async listMembers(
    _workspaceId: string,
    projectId: string,
  ): Promise<ProjectMember[]> {
    return executor(this.db)
      .select({ userId: user.id, name: user.name, email: user.email })
      .from(projectMember)
      .innerJoin(user, eq(user.id, projectMember.userId))
      .where(eq(projectMember.projectId, projectId))
      .orderBy(asc(user.name));
  }

  async addMember(
    _workspaceId: string,
    projectId: string,
    userId: string,
  ): Promise<boolean> {
    const rows = await executor(this.db)
      .insert(projectMember)
      .values({ projectId, userId })
      .onConflictDoNothing()
      .returning({ userId: projectMember.userId });
    return rows.length > 0;
  }

  async removeMember(
    _workspaceId: string,
    projectId: string,
    userId: string,
  ): Promise<boolean> {
    const rows = await executor(this.db)
      .delete(projectMember)
      .where(
        and(
          eq(projectMember.projectId, projectId),
          eq(projectMember.userId, userId),
        ),
      )
      .returning({ userId: projectMember.userId });
    return rows.length > 0;
  }
}
