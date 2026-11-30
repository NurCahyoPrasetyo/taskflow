import type { AuthSession, AuthUser } from "../ports/auth-service";

/**
 * Konteks setiap use case: siapa yang sedang login. Workspace ditambahkan di T-06,
 * permission dan `require()` di T-08.
 */
export type RequestContext = {
  user: AuthUser;
  session: AuthSession;
};
