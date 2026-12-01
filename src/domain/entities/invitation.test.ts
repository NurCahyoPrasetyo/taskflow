import { describe, expect, it } from "vitest";
import {
  InvitationEmailMismatchError,
  InvitationUnavailableError,
} from "../errors/domain-error";
import {
  assertAcceptable,
  invitationExpiresAt,
  invitationState,
  normalizeEmail,
} from "./invitation";

const now = new Date("2026-12-01T03:00:00Z");

describe("invitationExpiresAt", () => {
  it("berlaku 7 hari", () => {
    expect(invitationExpiresAt(now)).toEqual(new Date("2026-12-08T03:00:00Z"));
  });
});

describe("invitationState", () => {
  const expiresAt = invitationExpiresAt(now);

  it("tertunda selama belum lewat waktunya", () => {
    expect(invitationState({ status: "pending", expiresAt }, now)).toBe(
      "pending",
    );
  });

  it("tertunda yang lewat waktunya dianggap kedaluwarsa", () => {
    expect(invitationState({ status: "pending", expiresAt }, expiresAt)).toBe(
      "expired",
    );
  });

  it("status lain tidak berubah walau sudah lewat waktunya", () => {
    const later = new Date("2027-01-01");
    expect(invitationState({ status: "accepted", expiresAt }, later)).toBe(
      "accepted",
    );
    expect(invitationState({ status: "revoked", expiresAt }, later)).toBe(
      "revoked",
    );
  });
});

describe("assertAcceptable", () => {
  const invitation = {
    status: "pending" as const,
    expiresAt: invitationExpiresAt(now),
    email: "budi@contoh.id",
  };

  it("menerima email yang sama tanpa beda huruf besar/kecil", () => {
    expect(() =>
      assertAcceptable(invitation, " Budi@Contoh.ID ", now),
    ).not.toThrow();
  });

  it("menolak email akun yang berbeda", () => {
    expect(() => assertAcceptable(invitation, "sari@contoh.id", now)).toThrow(
      InvitationEmailMismatchError,
    );
  });

  it.each([
    ["accepted", { ...invitation, status: "accepted" as const }, now],
    ["revoked", { ...invitation, status: "revoked" as const }, now],
    ["expired", invitation, new Date("2026-12-09")],
  ])("menolak undangan %s", (reason, value, at) => {
    expect(() => assertAcceptable(value, "budi@contoh.id", at)).toThrow(
      new InvitationUnavailableError(reason as "accepted"),
    );
  });
});

it("normalizeEmail memangkas spasi dan memakai huruf kecil", () => {
  expect(normalizeEmail("  Sari@Contoh.ID ")).toBe("sari@contoh.id");
});
