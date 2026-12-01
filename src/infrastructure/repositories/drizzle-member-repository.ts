import { and, asc, eq, sql } from "drizzle-orm";
import type { Member, Membership } from "@/domain/entities/member";
import type { MemberRepository } from "@/domain/repositories/member-repository";
import type { MemberStatus } from "@/domain/value-objects/member-status";
import type { Database } from "../db/client";
import { executor } from "../db/drizzle-transaction-runner";
import { member, role, user, workspace } from "../db/schema";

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
    return { ...row!, status: row!.status as MemberStatus };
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
}
