import type {
  Project,
  ProjectListFilter,
  ProjectListItem,
  ProjectVisibility,
} from "../entities/project";

export interface ProjectRepository {
  create(
    input: Omit<Project, "id" | "status"> & { createdBy: string },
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
  /** Project yang belum dihapus dan terlihat oleh user, urut nama. */
  list(
    workspaceId: string,
    visibility: ProjectVisibility,
    filter?: ProjectListFilter,
  ): Promise<ProjectListItem[]>;
  /** Termasuk project yang sudah dihapus (soft delete), karena index unik tetap berlaku. */
  isSlugTaken(workspaceId: string, slug: string): Promise<boolean>;
}
