import { describe, expect, it } from "vitest";
import { AUTHENTICATION_FAILURES } from "@/domain/errors/domain-error";
import { authFailureMessage } from "./auth-message";

describe("authFailureMessage", () => {
  it("password salah menampilkan pesan ramah", () => {
    expect(authFailureMessage("invalid_credentials")).toBe(
      "Email atau kata sandi tidak cocok. Periksa lagi lalu coba masuk kembali.",
    );
  });

  it.each(AUTHENTICATION_FAILURES)(
    "%s punya pesan tanpa istilah teknis",
    (reason) => {
      const message = authFailureMessage(reason);
      expect(message).toBeTruthy();
      expect(message).not.toMatch(/error|token|session|password/i);
    },
  );
});
