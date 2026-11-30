import { redirect } from "next/navigation";
import { cache } from "react";
import type { RequestContext } from "@/application/context/request-context";
import { getAuthService } from "./container";
import { LOGIN_PATH } from "./routes";

/** Konteks user yang sedang login, atau null. Dibaca sekali per request. */
export const getOptionalRequestContext = cache(
  async (): Promise<RequestContext | null> =>
    (await getAuthService()).getSession(),
);

/**
 * Konteks user yang sedang login untuk halaman `(app)` dan server action.
 * Tanpa sesi yang valid, pengguna diarahkan ke halaman Masuk.
 */
export async function getRequestContext(): Promise<RequestContext> {
  const ctx = await getOptionalRequestContext();
  if (!ctx) redirect(LOGIN_PATH);
  return ctx;
}
