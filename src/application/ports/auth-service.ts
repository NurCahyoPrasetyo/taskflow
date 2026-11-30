export type AuthUser = {
  id: string;
  name: string;
  email: string;
};

export type AuthSession = {
  id: string;
  expiresAt: Date;
};

export type SignInInput = { email: string; password: string };
export type SignUpInput = SignInInput & { name: string };

/**
 * Akun dan sesi pengguna. Implementasi (Better Auth) membaca dan menulis cookie sesi
 * dari request yang sedang berjalan. Gagal daftar/masuk dilempar sebagai `AuthenticationError`.
 */
export interface AuthService {
  getSession(): Promise<{ user: AuthUser; session: AuthSession } | null>;
  signIn(input: SignInInput): Promise<void>;
  signUp(input: SignUpInput): Promise<void>;
  signOut(): Promise<void>;
}
