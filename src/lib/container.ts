// Wiring lapisan: satu-satunya tempat presentation mendapat implementasi infrastructure.
import { headers } from "next/headers";
import type { AuthService } from "@/application/ports/auth-service";
import { getAuth } from "@/infrastructure/auth/better-auth";
import { BetterAuthService } from "@/infrastructure/auth/better-auth-service";

/** Layanan akun untuk request yang sedang berjalan (membaca cookie sesi dari header). */
export async function getAuthService(): Promise<AuthService> {
  return new BetterAuthService(getAuth(), await headers());
}

/** Handler Better Auth untuk route `/api/auth/*`. */
export function handleAuthRequest(request: Request): Promise<Response> {
  return getAuth().handler(request);
}
