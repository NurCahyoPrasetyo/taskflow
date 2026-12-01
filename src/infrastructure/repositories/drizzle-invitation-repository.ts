import { and, desc, eq, sql } from "drizzle-orm";
import type {
  Invitation,
  InvitationDetails,
} from "@/domain/entities/invitation";
import type {
  InvitationRepository,
  NewInvitation,
} from "@/domain/repositories/invitation-repository";
import type { InvitationStatus } from "@/domain/value-objects/invitation-status";
import type { Database } from "../db/client";
import { executor } from "../db/drizzle-transaction-runner";
import { invitation, role, user, workspace } from "../db/schema";

// `token_hash` sengaja tidak ikut dibaca: setelah dibuat tidak ada yang membutuhkannya.
const columns = {
  id: invitation.id,
  workspaceId: invitation.workspaceId,
  email: invitation.email,
  roleId: invitation.roleId,
  status: invitation.status,
  invitedBy: invitation.invitedBy,
  expiresAt: invitation.expiresAt,
  createdAt: invitation.createdAt,
};

const detailColumns = {
  ...columns,
  workspaceName: workspace.name,
  roleName: role.name,
  roleIsSystem: role.isSystem,
  inviterName: user.name,
};

const withStatus = <T extends { status: string }>(row: T) => ({
  ...row,
  status: row.status as InvitationStatus,
});

export class DrizzleInvitationRepository implements InvitationRepository {
  constructor(private readonly db: Database) {}

  async create(input: NewInvitation): Promise<Invitation> {
    const [row] = await executor(this.db)
      .insert(invitation)
      .values(input)
      .returning(columns);
    return withStatus(row!);
  }

  async findByTokenHash(tokenHash: string): Promise<InvitationDetails | null> {
    const [row] = await this.details().where(
      eq(invitation.tokenHash, tokenHash),
    );
    return row ? withStatus(row) : null;
  }

  async findById(
    workspaceId: string,
    id: string,
  ): Promise<InvitationDetails | null> {
    const [row] = await this.details().where(
      and(eq(invitation.workspaceId, workspaceId), eq(invitation.id, id)),
    );
    return row ? withStatus(row) : null;
  }

  async listPending(workspaceId: string): Promise<InvitationDetails[]> {
    const rows = await this.details()
      .where(
        and(
          eq(invitation.workspaceId, workspaceId),
          eq(invitation.status, "pending"),
        ),
      )
      .orderBy(desc(invitation.createdAt));
    return rows.map(withStatus);
  }

  async findPendingByEmail(
    workspaceId: string,
    email: string,
  ): Promise<Invitation[]> {
    const rows = await executor(this.db)
      .select(columns)
      .from(invitation)
      .where(
        and(
          eq(invitation.workspaceId, workspaceId),
          eq(invitation.status, "pending"),
          sql`lower(${invitation.email}) = lower(${email.trim()})`,
        ),
      );
    return rows.map(withStatus);
  }

  async closePending(
    workspaceId: string,
    id: string,
    status: "accepted" | "revoked",
  ): Promise<boolean> {
    const rows = await executor(this.db)
      .update(invitation)
      .set({ status })
      .where(
        and(
          eq(invitation.workspaceId, workspaceId),
          eq(invitation.id, id),
          eq(invitation.status, "pending"),
        ),
      )
      .returning({ id: invitation.id });
    return rows.length > 0;
  }

  private details() {
    return executor(this.db)
      .select(detailColumns)
      .from(invitation)
      .innerJoin(workspace, eq(workspace.id, invitation.workspaceId))
      .innerJoin(role, eq(role.id, invitation.roleId))
      .innerJoin(user, eq(user.id, invitation.invitedBy))
      .$dynamic();
  }
}
