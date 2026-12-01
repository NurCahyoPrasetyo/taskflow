/** Pola `ILIKE` "mengandung": `%`, `_`, dan `\` di kata kunci dicari apa adanya. */
export function likePattern(search: string): string {
  return `%${search.replace(/[\\%_]/g, (char) => `\\${char}`)}%`;
}
