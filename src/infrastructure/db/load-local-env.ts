import { existsSync } from "node:fs";

/**
 * Memuat `.env.local` lalu `.env` untuk script di luar Next.js (drizzle-kit, seed, test).
 * Variabel yang sudah ada di environment tidak ditimpa. Jangan diimpor dari kode aplikasi:
 * akses filesystem di sini membuat bundler Next.js menyertakan seluruh project.
 */
export function loadLocalEnv() {
  for (const file of [".env.local", ".env"]) {
    if (existsSync(file)) process.loadEnvFile(file);
  }
}
