import { describe, expect, it } from "vitest";
import { ForbiddenError } from "@/domain/errors/domain-error";
import { createRequestContext, type UserContext } from "./request-context";

const userContext: UserContext = {
  user: { id: "user-1", name: "Sari", email: "sari@contoh.id" },
  session: { id: "session-1", expiresAt: new Date("2026-12-30") },
};

const membership = {
  memberId: "member-1",
  workspaceId: "ws-1",
  workspaceName: "Studio Sari",
  roleId: "role-1",
  roleIsSystem: true,
};

describe("createRequestContext", () => {
  it("berisi workspace, member, role, dan permission dari keanggotaan", () => {
    const ctx = createRequestContext(userContext, {
      ...membership,
      roleName: "Member",
      rolePermissions: ["task.create", "task.update"],
    });

    expect(ctx).toMatchObject({
      user: userContext.user,
      workspaceId: "ws-1",
      workspaceName: "Studio Sari",
      memberId: "member-1",
      roleId: "role-1",
      permissions: ["task.create", "task.update"],
    });
    expect(ctx.can("task.create")).toBe(true);
    expect(ctx.can("workspace.manage")).toBe(false);
  });

  it("require() menolak permission yang tidak dimiliki", () => {
    const ctx = createRequestContext(userContext, {
      ...membership,
      roleName: "Member",
      rolePermissions: ["task.create"],
    });

    expect(() => ctx.require("task.create")).not.toThrow();
    expect(() => ctx.require("client.manage")).toThrow(ForbiddenError);
  });

  it("Owner selalu lolos require()", () => {
    const ctx = createRequestContext(userContext, {
      ...membership,
      roleName: "Owner",
      rolePermissions: [],
    });

    expect(() => ctx.require("workspace.manage")).not.toThrow();
    expect(() => ctx.require("data.transfer")).not.toThrow();
  });
});
