import { describe, expect, it } from "vitest";
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from "@/domain/errors/domain-error";
import { domainErrorMessage } from "./domain-message";

describe("domainErrorMessage", () => {
  it("menjelaskan akses yang kurang tanpa menyebut kode permission", () => {
    const message = domainErrorMessage(new ForbiddenError("workspace.manage"));
    expect(message).toMatch(/tidak punya akses/);
    expect(message).not.toMatch(/workspace\.manage/);
  });

  it("menyebut data yang tidak ditemukan", () => {
    expect(domainErrorMessage(new NotFoundError("client", "c-1"))).toBe(
      "Client tidak ditemukan. Mungkin sudah dihapus.",
    );
    expect(domainErrorMessage(new NotFoundError("label", "l-1"))).toBe(
      "Data tidak ditemukan.",
    );
  });

  it("mengembalikan null untuk error lain", () => {
    expect(domainErrorMessage(new ConflictError("client", "code"))).toBeNull();
    expect(domainErrorMessage(new Error("db mati"))).toBeNull();
  });
});
