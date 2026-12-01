import type {
  Client,
  ClientFields,
  ClientListItem,
  ClientStatusFilter,
} from "../entities/client";

export type ClientListFilter = {
  /** Dicocokkan ke kode, nama, dan nama PIC tanpa beda huruf besar/kecil. */
  search?: string;
  status?: ClientStatusFilter;
};

export interface ClientRepository {
  create(
    input: Partial<ClientFields> &
      Pick<ClientFields, "code" | "name"> & {
        workspaceId: string;
        createdBy: string;
      },
  ): Promise<Client>;
  /** Client yang belum dihapus di workspace tersebut. */
  findById(workspaceId: string, id: string): Promise<Client | null>;
  /** Client yang sudah dihapus (soft delete), untuk dipulihkan. */
  findDeletedById(workspaceId: string, id: string): Promise<Client | null>;
  /** Client yang belum dihapus, urut nama. */
  list(
    workspaceId: string,
    filter: ClientListFilter,
  ): Promise<ClientListItem[]>;
  /**
   * Termasuk client yang sudah dihapus (soft delete), karena index unik tetap berlaku.
   * `exceptId` = client yang sedang diubah.
   */
  isCodeTaken(
    workspaceId: string,
    code: string,
    exceptId?: string,
  ): Promise<boolean>;
  update(
    workspaceId: string,
    id: string,
    changes: Partial<ClientFields & { isActive: boolean }>,
  ): Promise<void>;
  /** Project aktif (belum diarsipkan atau dihapus) milik client, tanpa melihat visibilitas. */
  countActiveProjects(workspaceId: string, clientId: string): Promise<number>;
  softDelete(workspaceId: string, id: string): Promise<void>;
  restore(workspaceId: string, id: string): Promise<void>;
}
