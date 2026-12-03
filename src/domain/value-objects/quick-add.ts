import { LABEL_NAME_MAX_LENGTH, sameLabelName } from "../entities/label";
import { isCalendarDate } from "./calendar-date";
import { normalizeClientCode } from "./client-code";
import type { Priority } from "./priority";
import { normalizeProjectAlias } from "./project-alias";

/**
 * Sintaks quick add: `<kode client/alias project> <judul> !p0-4 #label @dd-mm`.
 * Semua bagian boleh dilewati; teks tanpa sintaks seluruhnya menjadi judul.
 */

/** Project yang bisa dituju quick add, dengan nama-nama yang bisa diketik di depan judul. */
export type QuickAddProjectRef = {
  id: string;
  name: string;
  slug: string;
  clientCode: string;
  aliases: readonly string[];
};

export type QuickAdd = {
  /** Judul tanpa kata project di depan (bila dikenali) dan tanpa sintaks. */
  title: string;
  /** Kata di depan yang dikenali sebagai project/client, misal "bsc"; null bila tidak ada. */
  projectRef: string | null;
  /**
   * Project yang cocok dengan `projectRef`: satu = pasti, beberapa = kode client dengan
   * beberapa project (pengguna memilih), kosong = tidak dikenali.
   */
  projectIds: string[];
  priority: Priority | null;
  /** Nama label seperti diketik (tanpa `#`), tanpa dobel. */
  labels: string[];
  /** YYYY-MM-DD. */
  dueDate: string | null;
};

// Alias project bisa beberapa kata ("boss catalog"); dicoba dari yang terpanjang.
const MAX_PROJECT_REF_WORDS = 4;

const PRIORITY_TOKEN = /^!p([0-4])$/i;
// Label harus diawali huruf agar "#12" (nomor issue) tetap bagian judul.
const LABEL_TOKEN = /^#(\p{L}\S*)$/u;
const DATE_TOKEN = /^@(\d{1,2})[-/.](\d{1,2})(?:[-/.](\d{4}))?$/;

/** Kata tanggal relatif → jumlah hari dari hari ini. */
const RELATIVE_DAYS: Record<string, number> = {
  hariini: 0,
  "hari-ini": 0,
  besok: 1,
  lusa: 2,
};

function addDays(date: string, days: number): string {
  const at = new Date(`${date}T00:00:00Z`);
  at.setUTCDate(at.getUTCDate() + days);
  return at.toISOString().slice(0, 10);
}

const pad = (value: string) => value.padStart(2, "0");

/**
 * `@dd-mm` = tanggal itu yang terdekat mulai hari ini (sudah lewat tahun ini → tahun depan);
 * `@dd-mm-yyyy` = persis. Tanggal yang tidak ada (31-02) → null.
 */
export function parseQuickAddDate(token: string, today: string): string | null {
  if (!token.startsWith("@")) return null;
  const relative = RELATIVE_DAYS[token.slice(1).toLowerCase()];
  if (relative !== undefined) return addDays(today, relative);

  const match = DATE_TOKEN.exec(token);
  if (!match) return null;
  const [, day, month, year] = match;
  if (year) {
    const date = `${year}-${pad(month!)}-${pad(day!)}`;
    return isCalendarDate(date) ? date : null;
  }
  // 29-02 baru ada lagi paling lambat 4 tahun kemudian.
  const thisYear = Number(today.slice(0, 4));
  for (let year = thisYear; year <= thisYear + 4; year++) {
    const date = `${year}-${pad(month!)}-${pad(day!)}`;
    if (isCalendarDate(date) && date >= today) return date;
  }
  return null;
}

/** Project yang cocok dengan kata-kata di depan judul, beserta jumlah kata yang dipakai. */
function matchProject(
  words: readonly string[],
  projects: readonly QuickAddProjectRef[],
): { words: number; projectIds: string[] } | null {
  // Minimal satu kata tersisa untuk judul.
  const longest = Math.min(MAX_PROJECT_REF_WORDS, words.length - 1);
  for (let count = longest; count >= 1; count--) {
    const ref = normalizeProjectAlias(words.slice(0, count).join(" "));
    const byName = projects.filter(
      (p) =>
        p.aliases.includes(ref) ||
        p.slug === ref ||
        normalizeProjectAlias(p.name) === ref,
    );
    if (byName.length > 0) {
      return { words: count, projectIds: byName.map((p) => p.id) };
    }
    if (count === 1) {
      const code = normalizeClientCode(ref);
      const byClient = projects.filter((p) => p.clientCode === code);
      if (byClient.length > 0) {
        return { words: 1, projectIds: byClient.map((p) => p.id) };
      }
    }
  }
  return null;
}

/**
 * Baca satu baris quick add. `today` (YYYY-MM-DD, kalender Jakarta) dipakai untuk tanggal
 * relatif; `projects` = project yang boleh dituju. Token yang tidak sah (misal `!p9`,
 * `@rizaldi`, `#12`) tetap menjadi bagian judul. Prioritas/tanggal ganda: yang terakhir dipakai.
 */
export function parseQuickAdd(
  text: string,
  options: { today: string; projects: readonly QuickAddProjectRef[] },
): QuickAdd {
  const words: string[] = [];
  const labels: string[] = [];
  let priority: Priority | null = null;
  let dueDate: string | null = null;

  for (const token of text.trim().split(/\s+/).filter(Boolean)) {
    const priorityMatch = PRIORITY_TOKEN.exec(token);
    if (priorityMatch) {
      priority = Number(priorityMatch[1]) as Priority;
      continue;
    }
    const labelMatch = LABEL_TOKEN.exec(token);
    if (labelMatch && labelMatch[1]!.length <= LABEL_NAME_MAX_LENGTH) {
      const name = labelMatch[1]!;
      if (!labels.some((label) => sameLabelName(label, name))) {
        labels.push(name);
      }
      continue;
    }
    const date = parseQuickAddDate(token, options.today);
    if (date) {
      dueDate = date;
      continue;
    }
    words.push(token);
  }

  const match = matchProject(words, options.projects);
  return {
    title: words.slice(match?.words ?? 0).join(" "),
    projectRef: match ? words.slice(0, match.words).join(" ") : null,
    projectIds: match?.projectIds ?? [],
    priority,
    labels,
    dueDate,
  };
}

/**
 * Judul akhir setelah project dipilih: bila pengguna memilih project lain dari yang dikenali,
 * kata di depan dikembalikan ke judul (ternyata bukan nama project).
 */
export function quickAddTitle(quickAdd: QuickAdd, projectId: string): string {
  if (!quickAdd.projectRef || quickAdd.projectIds.includes(projectId)) {
    return quickAdd.title;
  }
  return `${quickAdd.projectRef} ${quickAdd.title}`;
}
