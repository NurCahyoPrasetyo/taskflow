// Wiring lapisan: satu-satunya tempat presentation mendapat implementasi infrastructure.
import { headers } from "next/headers";
import type { AuthService } from "@/application/ports/auth-service";
import { GetWhatsNewStatus } from "@/application/use-cases/whats-new/get-whats-new-status";
import { MarkWhatsNewSeen } from "@/application/use-cases/whats-new/mark-whats-new-seen";
import { getAuth } from "@/infrastructure/auth/better-auth";
import { BetterAuthService } from "@/infrastructure/auth/better-auth-service";
import { getDb } from "@/infrastructure/db/client";
import { DrizzleTransactionRunner } from "@/infrastructure/db/drizzle-transaction-runner";
import { DrizzleUserPreferenceRepository } from "@/infrastructure/repositories/drizzle-user-preference-repository";

/** Layanan akun untuk request yang sedang berjalan (membaca cookie sesi dari header). */
export async function getAuthService(): Promise<AuthService> {
  return new BetterAuthService(getAuth(), await headers());
}

/** Handler Better Auth untuk route `/api/auth/*`. */
export function handleAuthRequest(request: Request): Promise<Response> {
  return getAuth().handler(request);
}

function userPreferences() {
  return new DrizzleUserPreferenceRepository(getDb());
}

export function getWhatsNewStatus(): GetWhatsNewStatus {
  return new GetWhatsNewStatus(userPreferences());
}

export function markWhatsNewSeen(): MarkWhatsNewSeen {
  return new MarkWhatsNewSeen(
    userPreferences(),
    new DrizzleTransactionRunner(getDb()),
  );
}
