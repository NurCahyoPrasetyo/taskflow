export const LOGIN_PATH = "/login";
export const REGISTER_PATH = "/register";
/** Onboarding 3 langkah untuk user yang belum punya workspace. */
export const ONBOARDING_PATH = "/onboarding";
export const ONBOARDING_CLIENT_PATH = "/onboarding/client";
export const ONBOARDING_PROJECT_PATH = "/onboarding/project";
/** Halaman pertama setelah masuk. */
export const APP_HOME_PATH = "/today";

/** Halaman yang bisa dibuka tanpa login. Selain ini, semua halaman butuh sesi. */
const PUBLIC_PATHS = ["/", LOGIN_PATH, REGISTER_PATH, "/invite"];

export function isPublicPath(pathname: string): boolean {
  return PUBLIC_PATHS.some(
    (path) =>
      pathname === path || (path !== "/" && pathname.startsWith(`${path}/`)),
  );
}

/**
 * Tujuan setelah masuk dari parameter `next`. Hanya path internal yang diterima
 * agar link login tidak bisa dipakai mengarahkan ke situs lain.
 */
export function safeRedirectPath(next: unknown): string {
  if (typeof next !== "string") return APP_HOME_PATH;
  if (!next.startsWith("/") || next.startsWith("//") || next.includes("\\")) {
    return APP_HOME_PATH;
  }
  if (isPublicPath(next.split(/[?#]/)[0]!)) return APP_HOME_PATH;
  return next;
}

export function loginPathFor(next: string): string {
  return `${LOGIN_PATH}?next=${encodeURIComponent(next)}`;
}
