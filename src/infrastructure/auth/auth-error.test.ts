import { APIError } from "better-auth/api";
import { describe, expect, it } from "vitest";
import { AuthenticationError } from "@/domain/errors/domain-error";
import { toAuthenticationError } from "./auth-error";

describe("toAuthenticationError", () => {
  it("memetakan email/password salah ke invalid_credentials", () => {
    const error = toAuthenticationError(
      new APIError("UNAUTHORIZED", {
        code: "INVALID_EMAIL_OR_PASSWORD",
        message: "Invalid email or password",
      }),
    );

    expect(error).toBeInstanceOf(AuthenticationError);
    expect(error.reason).toBe("invalid_credentials");
  });

  it("memetakan email yang sudah terdaftar ke email_taken", () => {
    const error = toAuthenticationError(
      new APIError("UNPROCESSABLE_ENTITY", {
        code: "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL",
      }),
    );

    expect(error.reason).toBe("email_taken");
  });

  it("memetakan terlalu banyak percobaan ke too_many_attempts", () => {
    const error = toAuthenticationError(new APIError("TOO_MANY_REQUESTS"));

    expect(error.reason).toBe("too_many_attempts");
  });

  it("kode yang tidak dikenal menjadi unknown", () => {
    const error = toAuthenticationError(
      new APIError("BAD_REQUEST", { code: "SOMETHING_NEW" }),
    );

    expect(error.reason).toBe("unknown");
  });

  it("melempar ulang error yang bukan dari Better Auth", () => {
    const original = new Error("koneksi putus");

    expect(() => toAuthenticationError(original)).toThrow(original);
  });
});
