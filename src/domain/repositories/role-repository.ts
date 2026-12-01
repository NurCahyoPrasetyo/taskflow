import type {
  Role,
  RoleDraft,
  RoleUsage,
  RoleWithUsage,
} from "../entities/role";
import type { Permission } from "../value-objects/permission";

export interface RoleRepository {
  createMany(workspaceId: string, roles: readonly RoleDraft[]): Promise<Role[]>;
  /** Null bila nama sudah dipakai role lain di workspace ini (index unik). */
  create(workspaceId: string, draft: RoleDraft): Promise<Role | null>;
  /** Role bawaan dulu (Owner, Admin, Member), lalu role custom urut nama. */
  list(workspaceId: string): Promise<RoleWithUsage[]>;
  findById(workspaceId: string, id: string): Promise<Role | null>;
  /** Nama dibandingkan tanpa beda huruf besar/kecil; `exceptId` untuk ganti nama. */
  isNameTaken(
    workspaceId: string,
    name: string,
    exceptId?: string,
  ): Promise<boolean>;
  rename(workspaceId: string, id: string, name: string): Promise<void>;
  updatePermissions(
    workspaceId: string,
    id: string,
    permissions: readonly Permission[],
  ): Promise<void>;
  usage(workspaceId: string, id: string): Promise<RoleUsage>;
  /** Undangan lama (bukan tertunda) yang menunjuk role ini ikut dihapus. */
  delete(workspaceId: string, id: string): Promise<void>;
}
