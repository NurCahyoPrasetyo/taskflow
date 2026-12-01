import { describe, expect, it } from "vitest";
import { ForbiddenError } from "@/domain/errors/domain-error";
import {
  PERMISSIONS,
  type Permission,
} from "@/domain/value-objects/permission";
import { InMemoryStore } from "../testing/in-memory-repositories";
import { projectVisibility } from "./request-context";

// Tabel permission bawaan di prd.md#role--permission: setiap kode dicek untuk setiap role.
const EXPECTED: Record<"Owner" | "Admin" | "Member", readonly Permission[]> = {
  Owner: PERMISSIONS,
  Admin: PERMISSIONS,
  Member: ["project.view_all", "task.create", "task.update"],
};

describe.each(Object.entries(EXPECTED))(
  "role bawaan %s",
  (roleName, granted) => {
    const ctx = new InMemoryStore().addWorkspace(
      "user-1",
      roleName as keyof typeof EXPECTED,
    );

    it.each(PERMISSIONS.map((code) => [code, granted.includes(code)]))(
      "%s → %s",
      (code, allowed) => {
        expect(ctx.can(code as Permission)).toBe(allowed);
        if (allowed) {
          expect(() => ctx.require(code as Permission)).not.toThrow();
        } else {
          expect(() => ctx.require(code as Permission)).toThrow(ForbiddenError);
        }
      },
    );

    it("melihat semua project", () => {
      expect(projectVisibility(ctx)).toEqual({ scope: "all" });
    });
  },
);

describe("projectVisibility", () => {
  it("tanpa project.view_all hanya project tempat user ditambahkan", () => {
    const store = new InMemoryStore();
    const owner = store.addWorkspace("owner", "Owner");
    store.roles.find(
      (r) => r.workspaceId === owner.workspaceId && r.name === "Member",
    )!.permissions = ["task.create", "task.update"];

    const member = store.addMember(owner.workspaceId, "member", "Member");

    expect(projectVisibility(member)).toEqual({
      scope: "member",
      userId: "member",
    });
  });
});
