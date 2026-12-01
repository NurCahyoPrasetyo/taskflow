const MAX_ATTEMPTS = 50;

/**
 * Nilai pertama dari `candidate(1)`, `candidate(2)`, ... yang belum dipakai, untuk slug
 * atau kode yang harus unik. Index unik di database tetap menjadi penjaga terakhir.
 */
export async function findAvailable(
  candidate: (attempt: number) => string,
  isTaken: (value: string) => Promise<boolean>,
): Promise<string> {
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    const value = candidate(attempt);
    if (!(await isTaken(value))) return value;
  }
  // Hampir mustahil terjadi; angka acak mencegah loop tanpa akhir.
  return candidate(MAX_ATTEMPTS + 1 + Math.floor(Math.random() * 1_000_000));
}
