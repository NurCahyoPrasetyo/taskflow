import type {
  Project,
  ProjectFields,
  ProjectListFilter,
  ProjectListItem,
  ProjectMember,
  ProjectVisibility,
} from "../entities/project";
import type { ProjectStatus } from "../value-objects/project-status";

export interface ProjectRepository {
  create(
    input: Partial<ProjectFields> &
      Pick<ProjectFields, "clientId" | "name" | "slug"> & {
        workspaceId: string;
        createdBy: string;
      },
  ): Promise<Project>;
  /**
   * Project yang belum dihapus di workspace tersebut dan terlihat oleh user; project yang
   * tidak boleh dilihat dianggap tidak ada.
   */
  findById(
    workspaceId: string,
    id: string,
    visibility: ProjectVisibility,
  ): Promise<Project | null>;
  /** Sama dengan `findById`, dicari lewat alamat halaman, beserta client-nya. */
  findBySlug(
    workspaceId: string,
    slug: string,
    visibility: ProjectVisibility,
  ): Promise<ProjectListItem | null>;
  /** Project yang sudah dihapus (soft delete) dan terlihat oleh user, untuk dipulihkan. */
  findDeletedById(
    workspaceId: string,
    id: string,
    visibility: ProjectVisibility,
  ): Promise<Project | null>;
  /** Project yang belum dihapus dan terlihat oleh user, urut nama. */
  list(
    workspaceId: string,
    visibility: ProjectVisibility,
    filter?: ProjectListFilter,
  ): Promise<ProjectListItem[]>;
  /**
   * Termasuk project yang sudah dihapus (soft delete), karena index unik tetap berlaku.
   * `exceptId` = project yang sedang diubah.
   */
  isSlugTaken(
    workspaceId: string,
    slug: string,
    exceptId?: string,
  ): Promise<boolean>;
  update(
    workspaceId: string,
    id: string,
    changes: Partial<ProjectFields & { status: ProjectStatus }>,
  ): Promise<void>;
  softDelete(workspaceId: string, id: string): Promise<void>;
  restore(workspaceId: string, id: string): Promise<void>;

  /** Alias satu project, urut abjad. */
  listAliases(workspaceId: string, projectId: string): Promise<string[]>;
  /**
   * Semua alias di workspace (termasuk milik project yang dihapus; saring sendiri), untuk
   * mengenali project di quick add tanpa query per project.
   */
  listWorkspaceAliases(
    workspaceId: string,
  ): Promise<{ projectId: string; alias: string }[]>;
  /**
   * Alias dari `aliases` yang sudah dipakai project lain di workspace, termasuk project yang
   * dihapus (alias tetap miliknya agar bisa dipulihkan). `exceptProjectId` = project sendiri.
   */
  findTakenAliases(
    workspaceId: string,
    aliases: readonly string[],
    exceptProjectId?: string,
  ): Promise<string[]>;
  /** Ganti seluruh alias project dengan `aliases` (sudah dinormalkan). */
  replaceAliases(
    workspaceId: string,
    projectId: string,
    aliases: readonly string[],
  ): Promise<void>;

  /** User yang ditambahkan ke project, urut nama. */
  listMembers(workspaceId: string, projectId: string): Promise<ProjectMember[]>;
  /** False bila user sudah anggota project. */
  addMember(
    workspaceId: string,
    projectId: string,
    userId: string,
  ): Promise<boolean>;
  /** False bila user memang bukan anggota project. */
  removeMember(
    workspaceId: string,
    projectId: string,
    userId: string,
  ): Promise<boolean>;
}
