import type {
  AuthService,
  SignInInput,
  SignUpInput,
} from "@/application/ports/auth-service";
import { toAuthenticationError } from "./auth-error";
import type { Auth } from "./better-auth";

/** `AuthService` di atas Better Auth untuk satu request (header berisi cookie sesi). */
export class BetterAuthService implements AuthService {
  constructor(
    private readonly auth: Auth,
    private readonly headers: Headers,
  ) {}

  async getSession() {
    const result = await this.auth.api.getSession({ headers: this.headers });
    if (!result) return null;
    const { user, session } = result;
    return {
      user: { id: user.id, name: user.name, email: user.email },
      session: { id: session.id, expiresAt: session.expiresAt },
    };
  }

  async signIn({ email, password }: SignInInput) {
    try {
      await this.auth.api.signInEmail({
        body: { email, password },
        headers: this.headers,
      });
    } catch (error) {
      throw toAuthenticationError(error);
    }
  }

  async signUp({ name, email, password }: SignUpInput) {
    try {
      await this.auth.api.signUpEmail({
        body: { name, email, password },
        headers: this.headers,
      });
    } catch (error) {
      throw toAuthenticationError(error);
    }
  }

  async signOut() {
    await this.auth.api.signOut({ headers: this.headers });
  }
}
