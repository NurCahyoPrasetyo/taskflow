export function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(
      `${name} belum diisi. Salin .env.example menjadi .env.local lalu isi (lihat docs/03-guides/setup-database.md).`,
    );
  }
  return value;
}
