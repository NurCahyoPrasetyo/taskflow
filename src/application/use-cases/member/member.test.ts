import { describe, expect, it } from "vitest";
import {
  ConflictError,
  ForbiddenError,
  InvitationEmailMismatchError,
  InvitationUnavailableError,
  MemberRuleError,
  NotFoundError,
} from "@/domain/errors/domain-error";
import type { RequestContext } from "../../context/request-context";
import {
  directTx,
  FakeClock,
  FakeInvitationTokens,
  InMemoryStore,
  userContext,
} from "../../testing/in-memory-repositories";
import { ResolveRequestContext } from "../workspace/resolve-request-context";
import { AcceptInvitation } from "./accept-invitation";
import { ChangeMemberRole } from "./change-member-role";
import { GetInvitation } from "./get-invitation";
import { InviteMember } from "./invite-member";
import { ListMembers } from "./list-members";
import { RevokeInvitation } from "./revoke-invitation";
import { SetMemberStatus } from "./set-member-status";

function setup() {
  const store = new InMemoryStore();
  const tokens = new FakeInvitationTokens();
  const clock = new FakeClock();
  store.now = () => clock.now();
  const owner = store.addWorkspace("owner", "Owner");
  const { workspaceId } = owner;
  const roleId = (name: string) =>
    store.roles.find((r) => r.workspaceId === workspaceId && r.name === name)!
      .id;
  const memberOf = (userId: string) =>
    store.members.find(
      (m) => m.workspaceId === workspaceId && m.userId === userId,
    )!;
  const log = [store.activityLogger, directTx] as const;

  return {
    store,
    clock,
    owner,
    roleId,
    memberOf,
    invite: new InviteMember(
      store.memberRepository,
      store.invitationRepository,
      store.roleRepository,
      tokens,
      ...log,
      clock,
    ),
    revoke: new RevokeInvitation(store.invitationRepository, ...log),
    get: new GetInvitation(store.invitationRepository, tokens, clock),
    accept: new AcceptInvitation(
      store.invitationRepository,
      store.memberRepository,
      store.preferenceRepository,
      tokens,
      ...log,
      clock,
    ),
    list: new ListMembers(
      store.memberRepository,
      store.invitationRepository,
      store.roleRepository,
      clock,
    ),
    changeRole: new ChangeMemberRole(
      store.memberRepository,
      store.roleRepository,
      ...log,
    ),
    setStatus: new SetMemberStatus(store.memberRepository, ...log),
    resolve: new ResolveRequestContext(
      store.memberRepository,
      store.preferenceRepository,
    ),
  };
}

const lastLog = (store: InMemoryStore) => store.activityLogs.at(-1);

describe("InviteMember", () => {
  it("membuat undangan 7 hari dengan token yang hanya disimpan hash-nya", async () => {
    const { store, owner, roleId, invite } = setup();

    const result = await invite.execute(owner, {
      email: "  Budi@Contoh.ID ",
      roleId: roleId("Admin"),
    });

    expect(result).toMatchObject({
      email: "budi@contoh.id",
      roleName: "Admin",
      expiresAt: new Date("2026-12-08T03:00:00Z"),
    });
    expect(store.invitations).toEqual([
      expect.objectContaining({
        email: "budi@contoh.id",
        status: "pending",
        tokenHash: `hash:${result.token}`,
        invitedBy: "owner",
      }),
    ]);
    expect(lastLog(store)).toMatchObject({
      entityType: "invitation",
      action: "created",
      summary: 'User owner mengundang "budi@contoh.id" sebagai Admin',
    });
    expect(JSON.stringify(lastLog(store)!.changes)).not.toContain(result.token);
  });

  it("butuh permission Kelola anggota", async () => {
    const { store, owner, roleId, invite } = setup();
    const member = store.addMember(owner.workspaceId, "user-2", "Member");

    await expect(
      invite.execute(member, {
        email: "a@contoh.id",
        roleId: roleId("Member"),
      }),
    ).rejects.toBeInstanceOf(ForbiddenError);
    expect(store.invitations).toEqual([]);
  });

  it("hanya Owner yang bisa mengundang sebagai Owner", async () => {
    const { store, owner, roleId, invite } = setup();
    const admin = store.addMember(owner.workspaceId, "admin", "Admin");

    await expect(
      invite.execute(admin, { email: "a@contoh.id", roleId: roleId("Owner") }),
    ).rejects.toEqual(new MemberRuleError("owner_only"));
    await expect(
      invite.execute(owner, { email: "a@contoh.id", roleId: roleId("Owner") }),
    ).resolves.toMatchObject({ roleName: "Owner" });
  });

  it("menolak email anggota yang masih aktif", async () => {
    const { store, owner, roleId, invite } = setup();
    store.addMember(owner.workspaceId, "user-2", "Member");

    await expect(
      invite.execute(owner, {
        email: "USER-2@contoh.id",
        roleId: roleId("Admin"),
      }),
    ).rejects.toEqual(new ConflictError("member", "email"));
  });

  it("menolak role dari workspace lain", async () => {
    const { store, owner, invite } = setup();
    const other = store.addWorkspace("lain", "Owner");

    await expect(
      invite.execute(owner, { email: "a@contoh.id", roleId: other.roleId }),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it("undang ulang email yang sama membatalkan link lama", async () => {
    const { store, owner, roleId, invite, get } = setup();
    const first = await invite.execute(owner, {
      email: "budi@contoh.id",
      roleId: roleId("Member"),
    });
    const second = await invite.execute(owner, {
      email: "budi@contoh.id",
      roleId: roleId("Admin"),
    });

    expect((await get.execute({ token: first.token }))!.state).toBe("revoked");
    expect((await get.execute({ token: second.token }))!.state).toBe("pending");
    expect(store.activityLogs.map((l) => l.summary).slice(-3)).toEqual([
      'User owner mengundang "budi@contoh.id" sebagai Member',
      'User owner membatalkan undangan "budi@contoh.id"',
      'User owner mengundang "budi@contoh.id" sebagai Admin',
    ]);
  });
});

describe("GetInvitation", () => {
  it("menampilkan isi undangan dan menandai yang kedaluwarsa", async () => {
    const { clock, owner, roleId, invite, get } = setup();
    const { token } = await invite.execute(owner, {
      email: "budi@contoh.id",
      roleId: roleId("Admin"),
    });

    expect(await get.execute({ token })).toEqual({
      workspaceName: owner.workspaceName,
      roleName: "Admin",
      email: "budi@contoh.id",
      inviterName: "User owner",
      state: "pending",
      expiresAt: new Date("2026-12-08T03:00:00Z"),
    });

    clock.advanceDays(7);
    expect((await get.execute({ token }))!.state).toBe("expired");
  });

  it("link tidak dikenal atau rusak menghasilkan null", async () => {
    const { get } = setup();
    expect(await get.execute({ token: "token-9999999999999999" })).toBeNull();
    expect(await get.execute({ token: "../rusak" })).toBeNull();
  });
});

describe("AcceptInvitation", () => {
  async function invited(roleName = "Admin") {
    const ctx = setup();
    const created = await ctx.invite.execute(ctx.owner, {
      email: "budi@contoh.id",
      roleId: ctx.roleId(roleName),
    });
    ctx.store.userNames.set("budi", "Budi");
    const budi = userContext("budi");
    budi.user.name = "Budi";
    budi.user.email = "budi@contoh.id";
    return { ...ctx, token: created.token, budi };
  }

  it("bergabung dengan role dari undangan dan workspace itu jadi workspace aktif", async () => {
    const { store, owner, token, budi, accept, resolve } = await invited();

    await expect(accept.execute(budi, { token })).resolves.toEqual({
      workspaceId: owner.workspaceId,
    });

    const ctx = (await resolve.execute(budi))!;
    expect(ctx.workspaceId).toBe(owner.workspaceId);
    expect(ctx.can("member.manage")).toBe(true); // Admin
    expect(ctx.isOwner).toBe(false);
    expect(store.invitations[0]!.status).toBe("accepted");
    expect(store.defaultWorkspace.get("budi")).toBe(owner.workspaceId);
    expect(lastLog(store)).toMatchObject({
      workspaceId: owner.workspaceId,
      actorId: "budi",
      entityType: "member",
      action: "joined",
      summary: "Budi bergabung ke workspace sebagai Admin",
    });
  });

  it("link yang sama tidak bisa dipakai dua kali", async () => {
    const { store, owner, token, budi, accept, setStatus, memberOf } =
      await invited();
    await accept.execute(budi, { token });
    // Walau anggotanya kemudian dinonaktifkan, link lama tetap tidak berlaku.
    await setStatus.execute(owner, {
      memberId: memberOf("budi").id,
      status: "inactive",
    });

    await expect(accept.execute(budi, { token })).rejects.toEqual(
      new InvitationUnavailableError("accepted"),
    );
    expect(store.members.filter((m) => m.userId === "budi")).toHaveLength(1);
  });

  it("undangan kedaluwarsa ditolak", async () => {
    const { store, clock, token, budi, accept } = await invited();
    clock.advanceDays(8);

    await expect(accept.execute(budi, { token })).rejects.toEqual(
      new InvitationUnavailableError("expired"),
    );
    expect(store.members.some((m) => m.userId === "budi")).toBe(false);
  });

  it("undangan yang dibatalkan ditolak", async () => {
    const { store, owner, token, budi, accept, revoke } = await invited();
    await revoke.execute(owner, { invitationId: store.invitations[0]!.id });

    await expect(accept.execute(budi, { token })).rejects.toEqual(
      new InvitationUnavailableError("revoked"),
    );
  });

  it("akun dengan email lain ditolak", async () => {
    const { token, accept } = await invited();
    await expect(
      accept.execute(userContext("sari"), { token }),
    ).rejects.toBeInstanceOf(InvitationEmailMismatchError);
  });

  it("link tidak dikenal ditolak", async () => {
    const { budi, accept } = await invited();
    await expect(
      accept.execute(budi, { token: "token-9999999999999999" }),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it("akun yang sudah punya workspace lain ditolak (satu akun satu workspace)", async () => {
    const { store, token, budi, accept } = await invited();
    store.addWorkspace("budi", "Owner");

    await expect(accept.execute(budi, { token })).rejects.toEqual(
      new ConflictError("member", "workspace"),
    );
  });

  it("anggota yang pernah dinonaktifkan diaktifkan lagi dengan role undangan", async () => {
    const ctx = setup();
    ctx.store.addMember(ctx.owner.workspaceId, "budi", "Member");
    ctx.store.members.at(-1)!.status = "inactive";
    const { token } = await ctx.invite.execute(ctx.owner, {
      email: "budi@contoh.id",
      roleId: ctx.roleId("Admin"),
    });

    await ctx.accept.execute(
      {
        ...userContext("budi"),
        user: { ...userContext("budi").user, email: "budi@contoh.id" },
      },
      { token },
    );

    expect(ctx.memberOf("budi")).toMatchObject({
      status: "active",
      roleId: ctx.roleId("Admin"),
    });
    expect(ctx.store.members.filter((m) => m.userId === "budi")).toHaveLength(
      1,
    );
  });
});

describe("RevokeInvitation", () => {
  it("membatalkan undangan tertunda dan mencatat log", async () => {
    const { store, owner, roleId, invite, revoke, list } = setup();
    const { id } = await invite.execute(owner, {
      email: "budi@contoh.id",
      roleId: roleId("Member"),
    });

    await revoke.execute(owner, { invitationId: id });

    expect((await list.execute(owner)).invitations).toEqual([]);
    expect(lastLog(store)).toMatchObject({
      entityType: "invitation",
      entityId: id,
      action: "revoked",
    });
    await expect(
      revoke.execute(owner, { invitationId: id }),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it("butuh permission Kelola anggota", async () => {
    const { store, owner, roleId, invite, revoke } = setup();
    const { id } = await invite.execute(owner, {
      email: "budi@contoh.id",
      roleId: roleId("Member"),
    });
    const member = store.addMember(owner.workspaceId, "user-2", "Member");

    await expect(
      revoke.execute(member, { invitationId: id }),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });
});

describe("ListMembers", () => {
  it("Owner melihat anggota, undangan tertunda, dan semua role", async () => {
    const { store, clock, owner, roleId, invite, list } = setup();
    store.addMember(owner.workspaceId, "user-2", "Member");
    await invite.execute(owner, {
      email: "budi@contoh.id",
      roleId: roleId("Admin"),
    });
    clock.advanceDays(8);

    const result = await list.execute(owner);

    expect(result.canManage).toBe(true);
    expect(result.members.map((m) => [m.name, m.roleName, m.isSelf])).toEqual([
      ["User owner", "Owner", true],
      ["User user-2", "Member", false],
    ]);
    expect(result.invitations).toEqual([
      expect.objectContaining({
        email: "budi@contoh.id",
        roleName: "Admin",
        expired: true,
      }),
    ]);
    expect(result.roleOptions.map((r) => r.name)).toEqual([
      "Owner",
      "Admin",
      "Member",
    ]);
  });

  it("Owner satu-satunya terkunci; anggota lain bisa diubah", async () => {
    const { store, owner, list } = setup();
    store.addMember(owner.workspaceId, "user-2", "Member");

    const [self, other] = (await list.execute(owner)).members;

    expect(self).toMatchObject({
      roleChangeBlocker: "last_owner",
      statusChangeBlocker: "last_owner",
    });
    expect(other).toMatchObject({
      roleChangeBlocker: null,
      statusChangeBlocker: null,
    });
  });

  it("Admin tidak bisa memilih atau mengubah Owner", async () => {
    const { store, owner, list } = setup();
    const admin = store.addMember(owner.workspaceId, "admin", "Admin");

    const result = await list.execute(admin);

    expect(result.roleOptions.map((r) => r.name)).toEqual(["Admin", "Member"]);
    const ownerRow = result.members.find((m) => m.roleName === "Owner")!;
    expect(ownerRow.roleChangeBlocker).toBe("owner_only");
    expect(ownerRow.statusChangeBlocker).toBe("owner_only");
  });

  it("Member hanya melihat daftar anggota", async () => {
    const { store, owner, roleId, invite, list } = setup();
    await invite.execute(owner, {
      email: "budi@contoh.id",
      roleId: roleId("Admin"),
    });
    const member = store.addMember(owner.workspaceId, "user-2", "Member");

    const result = await list.execute(member);

    expect(result.canManage).toBe(false);
    expect(result.members).toHaveLength(2);
    expect(result.invitations).toEqual([]);
    expect(result.roleOptions).toEqual([]);
  });
});

describe("ChangeMemberRole", () => {
  it("memindahkan anggota ke role lain dan mencatat log", async () => {
    const { store, owner, roleId, memberOf, changeRole } = setup();
    store.addMember(owner.workspaceId, "user-2", "Member");
    const target = memberOf("user-2");

    await expect(
      changeRole.execute(owner, {
        memberId: target.id,
        roleId: roleId("Admin"),
      }),
    ).resolves.toEqual({ changed: true });

    expect(memberOf("user-2").roleId).toBe(roleId("Admin"));
    expect(store.contextOf(memberOf("user-2")).can("member.manage")).toBe(true);
    expect(lastLog(store)).toMatchObject({
      entityType: "member",
      action: "updated",
      summary:
        'User owner mengubah role "User user-2" dari Member menjadi Admin',
    });
  });

  it("role yang sama tidak ditulis dan tidak dicatat", async () => {
    const { store, owner, roleId, memberOf, changeRole } = setup();
    store.addMember(owner.workspaceId, "user-2", "Member");
    const logs = store.activityLogs.length;

    await expect(
      changeRole.execute(owner, {
        memberId: memberOf("user-2").id,
        roleId: roleId("Member"),
      }),
    ).resolves.toEqual({ changed: false });
    expect(store.activityLogs).toHaveLength(logs);
  });

  it("Owner terakhir tidak bisa menurunkan dirinya sendiri", async () => {
    const { owner, roleId, changeRole } = setup();
    await expect(
      changeRole.execute(owner, {
        memberId: owner.memberId,
        roleId: roleId("Admin"),
      }),
    ).rejects.toEqual(new MemberRuleError("last_owner"));
  });

  it("Admin tidak bisa mengubah Owner atau menjadikan Owner", async () => {
    const { store, owner, roleId, memberOf, changeRole } = setup();
    const admin = store.addMember(owner.workspaceId, "admin", "Admin");
    store.addMember(owner.workspaceId, "user-2", "Member");

    await expect(
      changeRole.execute(admin, {
        memberId: owner.memberId,
        roleId: roleId("Member"),
      }),
    ).rejects.toEqual(new MemberRuleError("owner_only"));
    await expect(
      changeRole.execute(admin, {
        memberId: memberOf("user-2").id,
        roleId: roleId("Owner"),
      }),
    ).rejects.toEqual(new MemberRuleError("owner_only"));
  });

  it("anggota dari workspace lain tidak ditemukan", async () => {
    const { store, owner, roleId, changeRole } = setup();
    const other = store.addWorkspace("lain", "Owner");

    await expect(
      changeRole.execute(owner, {
        memberId: other.memberId,
        roleId: roleId("Member"),
      }),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it("Member tidak boleh mengubah role", async () => {
    const { store, owner, roleId, changeRole } = setup();
    const member = store.addMember(owner.workspaceId, "user-2", "Member");

    await expect(
      changeRole.execute(member, {
        memberId: member.memberId,
        roleId: roleId("Admin"),
      }),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });
});

describe("SetMemberStatus", () => {
  it("menonaktifkan anggota sehingga ia tidak bisa membuka workspace, lalu mengaktifkannya lagi", async () => {
    const { store, owner, memberOf, setStatus, resolve } = setup();
    store.addMember(owner.workspaceId, "user-2", "Member");
    const memberId = memberOf("user-2").id;

    await setStatus.execute(owner, { memberId, status: "inactive" });
    expect(await resolve.execute(userContext("user-2"))).toBeNull();
    expect(lastLog(store)).toMatchObject({
      action: "deactivated",
      summary: 'User owner menonaktifkan anggota "User user-2"',
    });

    await setStatus.execute(owner, { memberId, status: "active" });
    expect((await resolve.execute(userContext("user-2")))?.workspaceId).toBe(
      owner.workspaceId,
    );
    expect(lastLog(store)).toMatchObject({
      action: "activated",
      summary: 'User owner mengaktifkan lagi anggota "User user-2"',
    });
  });

  it("Owner terakhir tidak bisa dinonaktifkan", async () => {
    const { store, owner, setStatus } = setup();
    const logs = store.activityLogs.length;

    await expect(
      setStatus.execute(owner, {
        memberId: owner.memberId,
        status: "inactive",
      }),
    ).rejects.toEqual(new MemberRuleError("last_owner"));
    expect(store.members[0]!.status).toBe("active");
    expect(store.activityLogs).toHaveLength(logs);
  });

  it("dengan dua Owner, Owner lain boleh dinonaktifkan", async () => {
    const { store, owner, memberOf, setStatus } = setup();
    store.addMember(owner.workspaceId, "owner-2", "Owner");

    await setStatus.execute(owner, {
      memberId: memberOf("owner-2").id,
      status: "inactive",
    });
    expect(memberOf("owner-2").status).toBe("inactive");
  });

  it("anggota tidak bisa menonaktifkan dirinya sendiri", async () => {
    const { store, owner, setStatus } = setup();
    const admin: RequestContext = store.addMember(
      owner.workspaceId,
      "admin",
      "Admin",
    );

    await expect(
      setStatus.execute(admin, {
        memberId: admin.memberId,
        status: "inactive",
      }),
    ).rejects.toEqual(new MemberRuleError("self_deactivate"));
  });
});
