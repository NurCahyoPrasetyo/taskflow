import { describe, expect, it } from "vitest";
import {
  AuthenticationError,
  DomainError,
  ForbiddenError,
  NotFoundError,
} from "./domain-error";

describe("domain errors", () => {
  it("NotFoundError menyimpan entitas dan id", () => {
    const error = new NotFoundError("task", "t-1");

    expect(error).toBeInstanceOf(DomainError);
    expect(error.name).toBe("NotFoundError");
    expect(error.code).toBe("not_found");
    expect(error.entity).toBe("task");
    expect(error.id).toBe("t-1");
  });

  it("ForbiddenError menyimpan kode permission", () => {
    const error = new ForbiddenError("task.delete_any");

    expect(error).toBeInstanceOf(DomainError);
    expect(error.code).toBe("forbidden");
    expect(error.permission).toBe("task.delete_any");
  });

  it("AuthenticationError menyimpan alasan gagal", () => {
    const error = new AuthenticationError("invalid_credentials");

    expect(error).toBeInstanceOf(DomainError);
    expect(error.code).toBe("authentication_failed");
    expect(error.reason).toBe("invalid_credentials");
  });
});
