import { describe, expect, it } from "vitest";
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ProtectedRoleError,
  RoleInUseError,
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

  it("menjelaskan aturan role bawaan dan role yang masih dipakai", () => {
    expect(
      domainErrorMessage(new ProtectedRoleError("change_permissions")),
    ).toMatch(/Akses Owner tidak bisa diubah/);
    expect(domainErrorMessage(new ProtectedRoleError("delete"))).toMatch(
      /tidak bisa dihapus/,
    );
    expect(domainErrorMessage(new RoleInUseError(2, 0))).toBe(
      "Role ini masih dipakai 2 anggota. Pindahkan mereka ke role lain dulu, lalu hapus lagi.",
    );
    expect(domainErrorMessage(new RoleInUseError(1, 3))).toMatch(
      /1 anggota dan 3 undangan yang belum diterima/,
    );
  });

  it("mengembalikan null untuk error lain", () => {
    expect(domainErrorMessage(new ConflictError("client", "code"))).toBeNull();
    expect(domainErrorMessage(new Error("db mati"))).toBeNull();
  });
});
