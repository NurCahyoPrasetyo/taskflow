import type { Project } from "../entities/project";

export interface ProjectRepository {
  create(input: Omit<Project, "id"> & { createdBy: string }): Promise<Project>;
  /** Project yang belum dihapus di workspace tersebut. */
  findById(workspaceId: string, id: string): Promise<Project | null>;
  /** Termasuk project yang sudah dihapus (soft delete), karena index unik tetap berlaku. */
  isSlugTaken(workspaceId: string, slug: string): Promise<boolean>;
}
