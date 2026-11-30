import { getSessionCookie } from "better-auth/cookies";

/**
 * Cek cepat apakah request membawa cookie sesi, tanpa query database. Dipakai proxy
 * untuk redirect awal; validasi sesi sebenarnya tetap di `getRequestContext()`.
 */
export function hasSessionCookie(request: Request): boolean {
  return Boolean(getSessionCookie(request));
}
