export const CLIENT_CODE_MIN_LENGTH = 2;
export const CLIENT_CODE_MAX_LENGTH = 10;
const DERIVED_CODE_LENGTH = 4;
const FALLBACK_CODE = "CLIENT";

// Bentuk badan usaha di depan nama tidak dipakai sebagai kode: "PT Nusantara" → NUSA.
const LEGAL_PREFIXES = new Set([
  "pt",
  "cv",
  "ud",
  "tbk",
  "yayasan",
  "koperasi",
]);

/** Kode singkat client: huruf besar dan angka, 2–10 karakter (dipakai quick add). */
export function isClientCode(value: string): boolean {
  return new RegExp(
    `^[A-Z0-9]{${CLIENT_CODE_MIN_LENGTH},${CLIENT_CODE_MAX_LENGTH}}$`,
  ).test(value);
}

export function normalizeClientCode(value: string): string {
  return value.trim().toUpperCase();
}

/** Kode bawaan bila pengguna tidak mengisi: 4 huruf pertama kata utama nama client. */
export function clientCodeFromName(name: string): string {
  const words = name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .split(/[^A-Z0-9]+/)
    .filter(Boolean);
  const main =
    words.find((word) => !LEGAL_PREFIXES.has(word.toLowerCase())) ?? words[0];
  const code = (main ?? "").slice(0, DERIVED_CODE_LENGTH);
  return code.length >= CLIENT_CODE_MIN_LENGTH ? code : FALLBACK_CODE;
}

/** Calon kode ke-`attempt` (mulai 1) bila kode bawaan sudah dipakai: NUSA, NUSA2, ... */
export function clientCodeCandidate(base: string, attempt: number): string {
  if (attempt <= 1) return base;
  const suffix = String(attempt);
  return `${base.slice(0, CLIENT_CODE_MAX_LENGTH - suffix.length)}${suffix}`;
}
