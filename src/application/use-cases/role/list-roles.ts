import { isOwnerRole } from "@/domain/entities/role";
import type { RoleRepository } from "@/domain/repositories/role-repository";
import type { RequestContext } from "../../context/request-context";
import type { RoleListDto } from "../../dto/role";

/**
 * Halaman Pengaturan → Role. Semua anggota boleh melihat isi role; mengubahnya butuh
 * `member.manage` (dicek ulang di use case perubahan).
 */
export class ListRoles {
  constructor(private readonly roles: RoleRepository) {}

  async execute(ctx: RequestContext): Promise<RoleListDto> {
    const roles = await this.roles.list(ctx.workspaceId);
    return {
      canManage: ctx.can("member.manage"),
      roles: roles.map((role) => ({
        id: role.id,
        name: role.name,
        permissions: role.permissions,
        isSystem: role.isSystem,
        memberCount: role.memberCount,
        isOwner: isOwnerRole(role),
      })),
    };
  }
}
