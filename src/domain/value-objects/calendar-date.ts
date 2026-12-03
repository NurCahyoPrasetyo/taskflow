// Tanggal kalender (YYYY-MM-DD) di Asia/Jakarta: UTC+7 tetap, tanpa musim panas.
const JAKARTA_OFFSET_MS = 7 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** Tanggal YYYY-MM-DD yang benar-benar ada di kalender (2026-02-30 ditolak). */
export function isCalendarDate(value: string): boolean {
  if (!DATE_PATTERN.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return (
    !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
  );
}

/** Hari apa `at` di Jakarta, misal 2026-12-01T18:00Z → "2026-12-02". */
export function jakartaDate(at: Date): string {
  return new Date(at.getTime() + JAKARTA_OFFSET_MS).toISOString().slice(0, 10);
}

/** Jumlah hari kalender dari `from` ke `to` (negatif bila `to` lebih awal). */
export function daysBetween(from: string, to: string): number {
  return Math.round(
    (Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS,
  );
}
