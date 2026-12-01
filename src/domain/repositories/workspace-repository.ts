import type { Workspace } from "../entities/workspace";

export interface WorkspaceRepository {
  /**
   * Null bila slug ternyata sudah dipakai (misal dua orang mendaftar dengan nama sama
   * pada saat bersamaan); pemanggil mencoba slug lain.
   */
  create(input: Omit<Workspace, "id">): Promise<Workspace | null>;
  findById(id: string): Promise<Workspace | null>;
  /** Slug workspace unik di seluruh aplikasi. */
  isSlugTaken(slug: string): Promise<boolean>;
  rename(id: string, name: string): Promise<void>;
}
