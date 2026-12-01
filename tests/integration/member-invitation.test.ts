// @vitest-environment node
import { and, eq } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";
import type {
  RequestContext,
  UserContext,
} from "@/application/context/request-context";
import { AcceptInvitation } from "@/application/use-cases/member/accept-invitation";
import { ChangeMemberRole } from "@/application/use-cases/member/change-member-role";
import { GetInvitation } from "@/application/use-cases/member/get-invitation";
import { InviteMember } from "@/application/use-cases/member/invite-member";
import { ListMembers } from "@/application/use-cases/member/list-members";
import { RevokeInvitation } from "@/application/use-cases/member/revoke-invitation";
import { SetMemberStatus } from "@/application/use-cases/member/set-member-status";
import { CreateWorkspace } from "@/application/use-cases/workspace/create-workspace";
import { ResolveRequestContext } from "@/application/use-cases/workspace/resolve-request-context";
import {
  InvitationUnavailableError,
  MemberRuleError,
} from "@/domain/errors/domain-error";
import { DrizzleActivityLogger } from "@/infrastructure/activity/drizzle-activity-logger";
import { CryptoInvitationTokens } from "@/infrastructure/auth/invitation-tokens";
import { createDatabase } from "@/infrastructure/db/client";
import {
  DrizzleTransactionRunner,
  executor,
} from "@/infrastructure/db/drizzle-transaction-runner";
import * as schema from "@/infrastructure/db/schema";
import { DrizzleInvitationRepository } from "@/infrastructure/repositories/drizzle-invitation-repository";
import { DrizzleMemberRepository } from "@/infrastructure/repositories/drizzle-member-repository";
import { DrizzleRoleRepository } from "@/infrastructure/repositories/drizzle-role-repository";
import { DrizzleUserPreferenceRepository } from "@/infrastructure/repositories/drizzle-user-preference-repository";
import { DrizzleWorkspaceRepository } from "@/infrastructure/repositories/drizzle-workspace-repository";

// Butuh database dev yang sudah dimigrasi. Semua berjalan di dalam transaksi test yang
// selalu dibatalkan, jadi tidak meninggalkan data.
const url = process.env.DATABASE_URL ?? "";

class Rollback extends Error {}

describe.skipIf(!url)(
  "anggota & undangan (integrasi)",
  { timeout: 60_000 },
  () => {
    const database = createDatabase(url || "postgres://skipped");
    const { db } = database;
    const tx = new DrizzleTransactionRunner(db);
    const preferences = new DrizzleUserPreferenceRepository(db);
    const members = new DrizzleMemberRepository(db);
    const roles = new DrizzleRoleRepository(db);
    const invitations = new DrizzleInvitationRepository(db);
    const tokens = new CryptoInvitationTokens();
    const activity = new DrizzleActivityLogger(db);
    const resolve = new ResolveRequestContext(members, preferences);
    const invite = new InviteMember(
      members,
      invitations,
      roles,
      tokens,
      activity,
      tx,
    );
    const accept = new AcceptInvitation(
      invitations,
      members,
      preferences,
      tokens,
      activity,
      tx,
    );
    const get = new GetInvitation(invitations, tokens);

    afterAll(() => database.close());

    async function insertUser(name: string): Promise<UserContext> {
      const id = `test-${crypto.randomUUID()}`;
      const user = { id, name, email: `${id}@test.local` };
      await executor(db).insert(schema.user).values(user);
      await executor(db).insert(schema.userPreference).values({ userId: id });
      return { user, session: { id: "session", expiresAt: new Date() } };
    }

    async function roleId(workspaceId: string, name: string) {
      const [row] = await executor(db)
        .select({ id: schema.role.id })
        .from(schema.role)
        .where(
          and(
            eq(schema.role.workspaceId, workspaceId),
            eq(schema.role.name, name),
          ),
        );
      return row!.id;
    }

    /** Owner + workspace di dalam transaksi yang dibatalkan. */
    async function withWorkspace(
      work: (owner: RequestContext) => Promise<void>,
    ) {
      await expect(
        tx.run(async () => {
          const ownerUser = await insertUser("Sari Owner");
          await new CreateWorkspace(
            new DrizzleWorkspaceRepository(db),
            roles,
            members,
            preferences,
            activity,
            tx,
          ).execute(ownerUser, { name: "Studio Undangan" });
          await work((await resolve.execute(ownerUser))!);
          throw new Rollback();
        }),
      ).rejects.toBeInstanceOf(Rollback);
    }

    it("undang → buka link → bergabung dengan role yang benar, semua tercatat", async () => {
      await withWorkspace(async (owner) => {
        const budi = await insertUser("Budi");
        const created = await invite.execute(owner, {
          email: budi.user.email.toUpperCase(),
          roleId: await roleId(owner.workspaceId, "Admin"),
        });

        // Hanya hash yang tersimpan.
        const [stored] = await executor(db)
          .select()
          .from(schema.invitation)
          .where(eq(schema.invitation.id, created.id));
        expect(stored!.tokenHash).toBe(tokens.hash(created.token));
        expect(stored!.tokenHash).not.toContain(created.token);
        expect(stored!.email).toBe(budi.user.email);

        expect(await get.execute({ token: created.token })).toMatchObject({
          workspaceName: "Studio Undangan",
          roleName: "Admin",
          inviterName: "Sari Owner",
          state: "pending",
        });

        await accept.execute(budi, { token: created.token });
        const ctx = (await resolve.execute(budi))!;
        expect(ctx.workspaceId).toBe(owner.workspaceId);
        expect(ctx.can("member.manage")).toBe(true);
        expect(ctx.isOwner).toBe(false);

        await expect(
          accept.execute(budi, { token: created.token }),
        ).rejects.toEqual(new InvitationUnavailableError("accepted"));

        const logs = await executor(db)
          .select({
            summary: schema.activityLog.summary,
            changes: schema.activityLog.changes,
          })
          .from(schema.activityLog)
          .where(eq(schema.activityLog.workspaceId, owner.workspaceId))
          .orderBy(schema.activityLog.createdAt);
        expect(logs.map((l) => l.summary)).toEqual(
          expect.arrayContaining([
            `Sari Owner mengundang "${budi.user.email}" sebagai Admin`,
            "Budi bergabung ke workspace sebagai Admin",
          ]),
        );
        expect(JSON.stringify(logs)).not.toContain(created.token);
      });
    });

    it("token kedaluwarsa atau dibatalkan ditolak", async () => {
      await withWorkspace(async (owner) => {
        const budi = await insertUser("Budi");
        const memberRole = await roleId(owner.workspaceId, "Member");
        const expired = await invite.execute(owner, {
          email: budi.user.email,
          roleId: memberRole,
        });
        await executor(db)
          .update(schema.invitation)
          .set({ expiresAt: new Date(Date.now() - 60_000) })
          .where(eq(schema.invitation.id, expired.id));

        expect((await get.execute({ token: expired.token }))!.state).toBe(
          "expired",
        );
        await expect(
          accept.execute(budi, { token: expired.token }),
        ).rejects.toEqual(new InvitationUnavailableError("expired"));

        // Undang ulang membatalkan yang lama; batalkan juga yang baru.
        const fresh = await invite.execute(owner, {
          email: budi.user.email,
          roleId: memberRole,
        });
        expect((await get.execute({ token: expired.token }))!.state).toBe(
          "revoked",
        );
        await new RevokeInvitation(invitations, activity, tx).execute(owner, {
          invitationId: fresh.id,
        });
        await expect(
          accept.execute(budi, { token: fresh.token }),
        ).rejects.toEqual(new InvitationUnavailableError("revoked"));
        expect(await invitations.listPending(owner.workspaceId)).toEqual([]);
        expect(await resolve.execute(budi)).toBeNull();
      });
    });

    it("ubah role, nonaktifkan, dan Owner terakhir terlindungi", async () => {
      await withWorkspace(async (owner) => {
        const budi = await insertUser("Budi");
        const { token } = await invite.execute(owner, {
          email: budi.user.email,
          roleId: await roleId(owner.workspaceId, "Member"),
        });
        await accept.execute(budi, { token });
        const budiMember = (await members.findByUserId(
          owner.workspaceId,
          budi.user.id,
        ))!;

        await new ChangeMemberRole(members, roles, activity, tx).execute(
          owner,
          {
            memberId: budiMember.id,
            roleId: await roleId(owner.workspaceId, "Admin"),
          },
        );
        expect((await resolve.execute(budi))!.can("member.manage")).toBe(true);

        const setStatus = new SetMemberStatus(members, activity, tx);
        await setStatus.execute(owner, {
          memberId: budiMember.id,
          status: "inactive",
        });
        expect(await resolve.execute(budi)).toBeNull();

        expect(await members.countActiveOwners(owner.workspaceId)).toBe(1);
        await expect(
          setStatus.execute(owner, {
            memberId: owner.memberId,
            status: "inactive",
          }),
        ).rejects.toEqual(new MemberRuleError("last_owner"));

        const list = await new ListMembers(members, invitations, roles).execute(
          owner,
        );
        expect(list.members.map((m) => [m.name, m.roleName, m.status])).toEqual(
          [
            ["Sari Owner", "Owner", "active"],
            ["Budi", "Admin", "inactive"],
          ],
        );
        expect(list.members[0]!.statusChangeBlocker).toBe("last_owner");
      });
    });
  },
);
