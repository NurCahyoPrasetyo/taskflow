import { redirect } from "next/navigation";
import { cache } from "react";
import type {
  RequestContext,
  UserContext,
} from "@/application/context/request-context";
import { getAuthService, resolveRequestContext } from "./container";
import { LOGIN_PATH, ONBOARDING_PATH } from "./routes";

/** User yang sedang login, atau null. Dibaca sekali per request. */
export const getOptionalUserContext = cache(
  async (): Promise<UserContext | null> =>
    (await getAuthService()).getSession(),
);

/** User yang sedang login; tanpa sesi yang valid diarahkan ke halaman Masuk. */
export async function getUserContext(): Promise<UserContext> {
  const ctx = await getOptionalUserContext();
  if (!ctx) redirect(LOGIN_PATH);
  return ctx;
}

/**
 * Konteks lengkap (user + workspace + permission) atau null bila user belum punya
 * workspace. Dibaca sekali per request.
 */
export const getOptionalRequestContext = cache(
  async (): Promise<RequestContext | null> =>
    resolveRequestContext().execute(await getUserContext()),
);

/**
 * Konteks untuk halaman `(app)` dan server action. Tanpa sesi diarahkan ke Masuk;
 * user yang belum punya workspace diarahkan ke onboarding.
 */
export async function getRequestContext(): Promise<RequestContext> {
  const ctx = await getOptionalRequestContext();
  if (!ctx) redirect(ONBOARDING_PATH);
  return ctx;
}
