export const PROJECT_ALIAS_MAX_LENGTH = 50;
export const PROJECT_ALIASES_MAX = 20;

/**
 * Bentuk alias yang disimpan: huruf kecil dan spasi dirapikan, jadi "BOSS  Catalog" dan
 * "boss catalog" dianggap alias yang sama (unik per workspace).
 */
export function normalizeProjectAlias(value: string): string {
  return value.normalize("NFKC").trim().replace(/\s+/g, " ").toLowerCase();
}

/**
 * Alias dari isian form (dipisah koma atau baris baru): dinormalkan, yang kosong dibuang,
 * dan yang dobel hanya diambil sekali. Urutan mengikuti yang diketik.
 */
export function parseProjectAliases(text: string): string[] {
  const aliases = new Set<string>();
  for (const part of text.split(/[,\n]/)) {
    const alias = normalizeProjectAlias(part);
    if (alias) aliases.add(alias);
  }
  return [...aliases];
}
