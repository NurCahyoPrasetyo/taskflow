import { describe, expect, it } from "vitest";
import { MemberRuleError } from "../errors/domain-error";
import { assertMemberChange, memberChangeBlocker } from "./member";

const owner = { userId: "owner", isOwner: true, status: "active" as const };
const member = { userId: "member", isOwner: false, status: "active" as const };

const base = {
  actorIsOwner: true,
  actorUserId: "actor",
  activeOwners: 2,
};

describe("memberChangeBlocker", () => {
  it("Owner boleh mengubah role dan menonaktifkan anggota biasa", () => {
    for (const change of [
      { kind: "role", toOwner: false },
      { kind: "role", toOwner: true },
      { kind: "deactivate" },
    ] as const) {
      expect(memberChangeBlocker({ ...base, target: member, change })).toBe(
        null,
      );
    }
  });

  it("selain Owner tidak boleh menjadikan, mengubah, atau menonaktifkan Owner", () => {
    const admin = { ...base, actorIsOwner: false };
    expect(
      memberChangeBlocker({
        ...admin,
        target: member,
        change: { kind: "role", toOwner: true },
      }),
    ).toBe("owner_only");
    expect(
      memberChangeBlocker({
        ...admin,
        target: owner,
        change: { kind: "role", toOwner: false },
      }),
    ).toBe("owner_only");
    expect(
      memberChangeBlocker({
        ...admin,
        target: owner,
        change: { kind: "deactivate" },
      }),
    ).toBe("owner_only");
    expect(
      memberChangeBlocker({
        ...admin,
        target: member,
        change: { kind: "role", toOwner: false },
      }),
    ).toBe(null);
  });

  it("Owner terakhir tidak bisa dinonaktifkan atau diturunkan", () => {
    const lastOwner = { ...base, activeOwners: 1, actorUserId: "owner" };
    expect(
      memberChangeBlocker({
        ...lastOwner,
        target: owner,
        change: { kind: "deactivate" },
      }),
    ).toBe("last_owner");
    expect(
      memberChangeBlocker({
        ...lastOwner,
        target: owner,
        change: { kind: "role", toOwner: false },
      }),
    ).toBe("last_owner");
  });

  it("Owner boleh menurunkan Owner lain selama masih ada Owner aktif", () => {
    expect(
      memberChangeBlocker({
        ...base,
        target: owner,
        change: { kind: "role", toOwner: false },
      }),
    ).toBe(null);
  });

  it("anggota tidak bisa menonaktifkan dirinya sendiri", () => {
    expect(
      memberChangeBlocker({
        ...base,
        actorUserId: "member",
        target: member,
        change: { kind: "deactivate" },
      }),
    ).toBe("self_deactivate");
  });

  it("mengaktifkan lagi tidak terhalang aturan Owner terakhir", () => {
    expect(
      memberChangeBlocker({
        ...base,
        activeOwners: 0,
        target: { ...owner, status: "inactive" },
        change: { kind: "activate" },
      }),
    ).toBe(null);
  });
});

it("assertMemberChange melempar MemberRuleError", () => {
  expect(() =>
    assertMemberChange({
      ...base,
      activeOwners: 1,
      target: owner,
      change: { kind: "deactivate" },
    }),
  ).toThrow(new MemberRuleError("last_owner"));
});
