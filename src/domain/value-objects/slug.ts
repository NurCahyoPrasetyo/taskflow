export const SLUG_MAX_LENGTH = 48;

/**
 * Slug URL dari teks bebas: huruf kecil, angka, dan tanda minus. Huruf beraksen
 * diganti huruf dasarnya. Bila hasilnya kosong (misal nama hanya emoji) dipakai `fallback`.
 */
export function slugify(text: string, fallback: string): string {
  const slug = text
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, SLUG_MAX_LENGTH)
    .replace(/^-+|-+$/g, "");
  return slug || fallback;
}

/** Calon slug ke-`attempt` (mulai 1): `nama`, `nama-2`, `nama-3`, ... */
export function slugCandidate(base: string, attempt: number): string {
  if (attempt <= 1) return base;
  const suffix = `-${attempt}`;
  return `${base.slice(0, SLUG_MAX_LENGTH - suffix.length).replace(/-+$/, "")}${suffix}`;
}
