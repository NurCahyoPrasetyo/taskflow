import type { Client } from "../entities/client";

export interface ClientRepository {
  create(input: Omit<Client, "id"> & { createdBy: string }): Promise<Client>;
  /** Client yang belum dihapus di workspace tersebut. */
  findById(workspaceId: string, id: string): Promise<Client | null>;
  /** Termasuk client yang sudah dihapus (soft delete), karena index unik tetap berlaku. */
  isCodeTaken(workspaceId: string, code: string): Promise<boolean>;
}
