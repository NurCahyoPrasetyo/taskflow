import { and, asc, count, eq, sql } from "drizzle-orm";
import type {
  Member,
  MemberDetails,
  Membership,
} from "@/domain/entities/member";
import { OWNER_ROLE_NAME } from "@/domain/entities/role";
import type { MemberRepository } from "@/domain/repositories/member-repository";
import type { MemberStatus } from "@/domain/value-objects/member-status";
import type { Database } from "../db/client";
import { executor } from "../db/drizzle-transaction-runner";
import { member, role, user, workspace } from "../db/schema";

const memberColumns = {
  id: member.id,
  workspaceId: member.workspaceId,
  userId: member.userId,
  roleId: member.roleId,
  status: member.status,
};

const detailColumns = {
  ...memberColumns,
  name: user.name,
  email: user.email,
  roleName: role.name,
  roleIsSystem: role.isSystem,
  joinedAt: member.joinedAt,
};

const withStatus = <T extends { status: string }>(row: T) => ({
  ...row,
  status: row.status as MemberStatus,
});

export class DrizzleMemberRepository implements MemberRepository {
  constructor(private readonly db: Database) {}

  async create(
    input: Pick<Member, "workspaceId" | "userId" | "roleId">,
  ): Promise<Member> {
    const [row] = await executor(this.db)
      .insert(member)
      .values(input)
      .returning({
        id: member.id,
        workspaceId: member.workspaceId,
        userId: member.userId,
        roleId: member.roleId,
        status: member.status,
      });
    return withStatus(row!);
  }

  async findActiveMembership(
    userId: string,
    preferredWorkspaceId: string | null,
  ): Promise<Membership | null> {
    // Workspace pilihan diurutkan paling atas; bila tidak ada, yang paling awal diikuti.
    const order = [asc(member.joinedAt)];
    if (preferredWorkspaceId) {
      order.unshift(
        sql`case when ${member.workspaceId} = ${preferredWorkspaceId} then 0 else 1 end`,
      );
    }

    const [row] = await executor(this.db)
      .select({
        memberId: member.id,
        workspaceId: member.workspaceId,
        workspaceName: workspace.name,
        roleId: role.id,
        roleName: role.name,
        roleIsSystem: role.isSystem,
        rolePermissions: role.permissions,
      })
      .from(member)
      .innerJoin(workspace, eq(workspace.id, member.workspaceId))
      .innerJoin(role, eq(role.id, member.roleId))
      .where(and(eq(member.userId, userId), eq(member.status, "active")))
      .orderBy(...order)
      .limit(1);
    return row ?? null;
  }

  async listUsers(
    workspaceId: string,
  ): Promise<{ userId: string; name: string }[]> {
    return executor(this.db)
      .select({ userId: member.userId, name: user.name })
      .from(member)
      .innerJoin(user, eq(user.id, member.userId))
      .where(eq(member.workspaceId, workspaceId))
      .orderBy(asc(user.name));
  }

  async list(workspaceId: string): Promise<MemberDetails[]> {
    const rows = await this.details()
      .where(eq(member.workspaceId, workspaceId))
      .orderBy(
        sql`case when ${member.status} = 'active' then 0 else 1 end`,
        asc(sql`lower(${user.name})`),
      );
    return rows.map(withStatus);
  }

  async findById(
    workspaceId: string,
    id: string,
  ): Promise<MemberDetails | null> {
    const [row] = await this.details().where(
      and(eq(member.workspaceId, workspaceId), eq(member.id, id)),
    );
    return row ? withStatus(row) : null;
  }

  async findByUserId(
    workspaceId: string,
    userId: string,
  ): Promise<Member | null> {
    const [row] = await executor(this.db)
      .select(memberColumns)
      .from(member)
      .where(
        and(eq(member.workspaceId, workspaceId), eq(member.userId, userId)),
      );
    return row ? withStatus(row) : null;
  }

  async findByEmail(
    workspaceId: string,
    email: string,
  ): Promise<Member | null> {
    const [row] = await executor(this.db)
      .select(memberColumns)
      .from(member)
      .innerJoin(user, eq(user.id, member.userId))
      .where(
        and(
          eq(member.workspaceId, workspaceId),
          sql`lower(${user.email}) = lower(${email.trim()})`,
        ),
      );
    return row ? withStatus(row) : null;
  }

  async countActiveOwners(workspaceId: string): Promise<number> {
    const [row] = await executor(this.db)
      .select({ total: count() })
      .from(member)
      .innerJoin(role, eq(role.id, member.roleId))
      .where(
        and(
          eq(member.workspaceId, workspaceId),
          eq(member.status, "active"),
          eq(role.isSystem, true),
          eq(role.name, OWNER_ROLE_NAME),
        ),
      );
    return row?.total ?? 0;
  }

  async update(
    workspaceId: string,
    id: string,
    changes: Partial<{ roleId: string; status: MemberStatus }>,
  ): Promise<void> {
    await executor(this.db)
      .update(member)
      .set(changes)
      .where(and(eq(member.workspaceId, workspaceId), eq(member.id, id)));
  }

  private details() {
    return executor(this.db)
      .select(detailColumns)
      .from(member)
      .innerJoin(user, eq(user.id, member.userId))
      .innerJoin(role, eq(role.id, member.roleId))
      .$dynamic();
  }
}
