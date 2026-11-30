import { isAPIError } from "better-auth/api";
import {
  AuthenticationError,
  type AuthenticationFailure,
} from "@/domain/errors/domain-error";

const FAILURE_BY_CODE: Record<string, AuthenticationFailure> = {
  INVALID_EMAIL_OR_PASSWORD: "invalid_credentials",
  INVALID_PASSWORD: "invalid_credentials",
  INVALID_EMAIL: "invalid_credentials",
  CREDENTIAL_ACCOUNT_NOT_FOUND: "invalid_credentials",
  USER_ALREADY_EXISTS: "email_taken",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "email_taken",
  PASSWORD_TOO_SHORT: "weak_password",
  PASSWORD_TOO_LONG: "weak_password",
};

/** Mengubah error Better Auth menjadi `AuthenticationError`; error lain dilempar ulang. */
export function toAuthenticationError(error: unknown): AuthenticationError {
  if (!isAPIError(error)) throw error;
  if (error.statusCode === 429)
    return new AuthenticationError("too_many_attempts");
  const code = error.body?.code;
  return new AuthenticationError((code && FAILURE_BY_CODE[code]) || "unknown");
}
