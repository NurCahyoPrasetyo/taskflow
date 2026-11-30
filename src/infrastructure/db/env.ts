import { existsSync } from "node:fs";

/**
 * Memuat `.env.local` lalu `.env` untuk script di luar Next.js (drizzle-kit, seed, test).
 * Variabel yang sudah ada di environment tidak ditimpa.
 */
export function loadLocalEnv() {
  for (const file of [".env.local", ".env"]) {
    if (existsSync(file)) process.loadEnvFile(file);
  }
}

export function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(
      `${name} belum diisi. Salin .env.example menjadi .env.local lalu isi (lihat docs/03-guides/setup-database.md).`,
    );
  }
  return value;
}
