import type { AuthenticationFailure } from "@/domain/errors/domain-error";

const MESSAGES: Record<AuthenticationFailure, string> = {
  invalid_credentials:
    "Email atau kata sandi tidak cocok. Periksa lagi lalu coba masuk kembali.",
  email_taken:
    "Email ini sudah terdaftar. Silakan masuk dengan email tersebut.",
  weak_password: "Kata sandi minimal 8 karakter.",
  too_many_attempts:
    "Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.",
  unknown: "Ada kendala saat memproses permintaanmu. Coba lagi sebentar lagi.",
};

export function authFailureMessage(reason: AuthenticationFailure): string {
  return MESSAGES[reason];
}
