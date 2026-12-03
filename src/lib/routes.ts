export const LOGIN_PATH = "/login";
export const REGISTER_PATH = "/register";
/** Onboarding 3 langkah untuk user yang belum punya workspace. */
export const ONBOARDING_PATH = "/onboarding";
export const ONBOARDING_CLIENT_PATH = "/onboarding/client";
export const ONBOARDING_PROJECT_PATH = "/onboarding/project";
/** Halaman pertama setelah masuk. */
export const APP_HOME_PATH = "/today";
export const MEMBERS_PATH = "/settings/members";
export const LABELS_PATH = "/settings/labels";
export const CLIENTS_PATH = "/clients";

export const PROJECTS_PATH = "/projects";

/** Halaman detail satu client. */
export function clientPath(id: string): string {
  return `${CLIENTS_PATH}/${encodeURIComponent(id)}`;
}

/** Halaman satu project, lewat alamatnya (slug). */
export function projectPath(slug: string): string {
  return `${PROJECTS_PATH}/${encodeURIComponent(slug)}`;
}

/** Halaman project dengan panel detail satu tugas terbuka. */
export function taskPath(projectSlug: string, taskId: string): string {
  return `${projectPath(projectSlug)}?task=${encodeURIComponent(taskId)}`;
}

/** Slug project dari path halaman project (`/projects/<slug>/...`), selain itu null. */
export function projectSlugOf(pathname: string): string | null {
  const match = /^\/projects\/([^/?#]+)/.exec(pathname);
  if (!match) return null;
  try {
    return decodeURIComponent(match[1]!);
  } catch {
    return null;
  }
}

const INVITE_PREFIX = "/invite/";

/** Halaman terima undangan untuk token ini. */
export function invitePath(token: string): string {
  return INVITE_PREFIX + encodeURIComponent(token);
}

/** Path `/invite/<token>` yang utuh (tanpa query, tanpa sub-path). */
export function isInvitePath(value: unknown): value is `/invite/${string}` {
  return typeof value === "string" && /^\/invite\/[A-Za-z0-9_-]+$/.test(value);
}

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
  // Halaman undangan publik, tetapi tujuan wajar setelah masuk dari link undangan.
  if (isInvitePath(next)) return next;
  if (isPublicPath(next.split(/[?#]/)[0]!)) return APP_HOME_PATH;
  return next;
}

export function loginPathFor(next: string): string {
  return `${LOGIN_PATH}?next=${encodeURIComponent(next)}`;
}
