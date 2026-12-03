import { describe, expect, it } from "vitest";
import {
  ChecklistFullError,
  ClientInUseError,
  ConflictError,
  ForbiddenError,
  InvitationEmailMismatchError,
  InvitationUnavailableError,
  MemberRuleError,
  NotFoundError,
  ProtectedRoleError,
  QuickAddProjectRequiredError,
  RoleInUseError,
  TaskStatusTransitionError,
  UndoUnavailableError,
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
    expect(domainErrorMessage(new NotFoundError("task", "t-1"))).toBe(
      "Tugas tidak ditemukan. Mungkin sudah dihapus.",
    );
    expect(domainErrorMessage(new NotFoundError("contact", "c-1"))).toBe(
      "Data tidak ditemukan.",
    );
  });

  it("menjelaskan aturan status, urungkan, dan checklist penuh", () => {
    expect(
      domainErrorMessage(new TaskStatusTransitionError("done", "blocked")),
    ).toMatch(/perlu dibuka lagi dulu/);
    expect(domainErrorMessage(new UndoUnavailableError())).toMatch(
      /sudah diubah lagi/,
    );
    expect(domainErrorMessage(new ChecklistFullError(100))).toMatch(/100 poin/);
  });

  it("meminta memilih project saat quick add", () => {
    expect(domainErrorMessage(new QuickAddProjectRequiredError(0))).toBe(
      "Pilih project untuk tugas ini dulu.",
    );
    expect(domainErrorMessage(new QuickAddProjectRequiredError(2))).toMatch(
      /beberapa project/,
    );
  });

  it("menjelaskan client yang masih punya project aktif", () => {
    expect(domainErrorMessage(new ClientInUseError(2))).toBe(
      "Client ini masih punya 2 project aktif. Arsipkan project-nya dulu, atau nonaktifkan client saja.",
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

  it("menjelaskan aturan anggota dan undangan", () => {
    expect(domainErrorMessage(new MemberRuleError("last_owner"))).toMatch(
      /minimal satu Owner/,
    );
    expect(domainErrorMessage(new MemberRuleError("owner_only"))).toMatch(
      /Hanya Owner/,
    );
    expect(
      domainErrorMessage(new InvitationUnavailableError("expired")),
    ).toMatch(/kedaluwarsa/);
    expect(domainErrorMessage(new InvitationEmailMismatchError())).toMatch(
      /email lain/,
    );
  });

  it("mengembalikan null untuk error lain", () => {
    expect(domainErrorMessage(new ConflictError("client", "code"))).toBeNull();
    expect(domainErrorMessage(new Error("db mati"))).toBeNull();
  });
});
