import { and, asc, count, eq, ne, sql } from "drizzle-orm";
import {
  effectivePermissions,
  OWNER_ROLE_NAME,
  type Role,
  type RoleDraft,
  type RoleUsage,
  type RoleWithUsage,
} from "@/domain/entities/role";
import type { RoleRepository } from "@/domain/repositories/role-repository";
import type { Permission } from "@/domain/value-objects/permission";
import type { Database } from "../db/client";
import { executor } from "../db/drizzle-transaction-runner";
import { invitation, member, role } from "../db/schema";

const columns = {
  id: role.id,
  workspaceId: role.workspaceId,
  name: role.name,
  permissions: role.permissions,
  isSystem: role.isSystem,
};

const toRole = (
  row: Omit<Role, "permissions"> & { permissions: string[] },
): Role => ({
  ...row,
  permissions: effectivePermissions(row),
});

export class DrizzleRoleRepository implements RoleRepository {
  constructor(private readonly db: Database) {}

  async createMany(
    workspaceId: string,
    roles: readonly RoleDraft[],
  ): Promise<Role[]> {
    const rows = await executor(this.db)
      .insert(role)
      .values(roles.map((draft) => ({ ...draft, workspaceId })))
      .returning(columns);
    return rows.map(toRole);
  }

  async create(workspaceId: string, draft: RoleDraft): Promise<Role | null> {
    const [row] = await executor(this.db)
      .insert(role)
      .values({ ...draft, workspaceId })
      .onConflictDoNothing()
      .returning(columns);
    return row ? toRole(row) : null;
  }

  async list(workspaceId: string): Promise<RoleWithUsage[]> {
    const rows = await executor(this.db)
      .select({ ...columns, memberCount: count(member.id) })
      .from(role)
      .leftJoin(member, eq(member.roleId, role.id))
      .where(eq(role.workspaceId, workspaceId))
      .groupBy(role.id)
      .orderBy(
        // Role bawaan dulu dengan urutan tetap Owner, Admin, Member; lalu custom urut nama.
        sql`case when ${role.isSystem} then case ${role.name} when ${OWNER_ROLE_NAME} then 0 when 'Admin' then 1 else 2 end else 3 end`,
        asc(sql`lower(${role.name})`),
      );
    return rows.map(({ memberCount, ...row }) => ({
      ...toRole(row),
      memberCount,
    }));
  }

  async findById(workspaceId: string, id: string): Promise<Role | null> {
    const [row] = await executor(this.db)
      .select(columns)
      .from(role)
      .where(and(eq(role.workspaceId, workspaceId), eq(role.id, id)));
    return row ? toRole(row) : null;
  }

  async isNameTaken(
    workspaceId: string,
    name: string,
    exceptId?: string,
  ): Promise<boolean> {
    const [row] = await executor(this.db)
      .select({ id: role.id })
      .from(role)
      .where(
        and(
          eq(role.workspaceId, workspaceId),
          sql`lower(${role.name}) = lower(${name.trim()})`,
          exceptId ? ne(role.id, exceptId) : undefined,
        ),
      )
      .limit(1);
    return Boolean(row);
  }

  async rename(workspaceId: string, id: string, name: string): Promise<void> {
    await executor(this.db)
      .update(role)
      .set({ name, updatedAt: new Date() })
      .where(and(eq(role.workspaceId, workspaceId), eq(role.id, id)));
  }

  async updatePermissions(
    workspaceId: string,
    id: string,
    permissions: readonly Permission[],
  ): Promise<void> {
    await executor(this.db)
      .update(role)
      .set({ permissions: [...permissions], updatedAt: new Date() })
      .where(and(eq(role.workspaceId, workspaceId), eq(role.id, id)));
  }

  async usage(workspaceId: string, id: string): Promise<RoleUsage> {
    const db = executor(this.db);
    const [[members], [invitations]] = await Promise.all([
      db
        .select({ total: count() })
        .from(member)
        .where(and(eq(member.workspaceId, workspaceId), eq(member.roleId, id))),
      db
        .select({ total: count() })
        .from(invitation)
        .where(
          and(
            eq(invitation.workspaceId, workspaceId),
            eq(invitation.roleId, id),
            eq(invitation.status, "pending"),
          ),
        ),
    ]);
    return {
      members: members?.total ?? 0,
      pendingInvitations: invitations?.total ?? 0,
    };
  }

  async delete(workspaceId: string, id: string): Promise<void> {
    const db = executor(this.db);
    // Undangan lama (diterima/dibatalkan/kedaluwarsa) hanya riwayat; FK-nya menahan hapus role.
    await db
      .delete(invitation)
      .where(
        and(eq(invitation.workspaceId, workspaceId), eq(invitation.roleId, id)),
      );
    await db
      .delete(role)
      .where(and(eq(role.workspaceId, workspaceId), eq(role.id, id)));
  }
}
