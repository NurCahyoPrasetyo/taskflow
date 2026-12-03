import type { Label, LabelWithUsage } from "../entities/label";

export interface LabelRepository {
  /** Semua label workspace, urut nama, beserta jumlah tugas yang memakainya. */
  list(workspaceId: string): Promise<LabelWithUsage[]>;
  findById(workspaceId: string, id: string): Promise<Label | null>;
  /** Label dari `ids` yang ada di workspace; id lain diabaikan. */
  findByIds(workspaceId: string, ids: readonly string[]): Promise<Label[]>;
  /** Dibandingkan tanpa beda huruf besar/kecil. `exceptId` = label yang sedang diubah. */
  isNameTaken(
    workspaceId: string,
    name: string,
    exceptId?: string,
  ): Promise<boolean>;
  create(input: Omit<Label, "id">): Promise<Label>;
  update(
    workspaceId: string,
    id: string,
    changes: Partial<Pick<Label, "name" | "color">>,
  ): Promise<void>;
  /** Hapus permanen; label ikut lepas dari semua tugas. */
  delete(workspaceId: string, id: string): Promise<void>;
}
