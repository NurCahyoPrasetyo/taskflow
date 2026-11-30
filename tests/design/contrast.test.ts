import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// Memastikan pasangan warna teks/latar di globals.css lolos WCAG AA di tema terang dan gelap.
const css = readFileSync(
  path.join(process.cwd(), "src/app/globals.css"),
  "utf8",
);

function tokensOf(selector: string): Record<string, string> {
  const block = css.match(new RegExp(`^${selector} \\{([^}]*)\\}`, "m"));
  if (!block) throw new Error(`Blok ${selector} tidak ditemukan`);
  return Object.fromEntries(
    [...block[1]!.matchAll(/--([\w-]+):\s*([^;]+);/g)].map((m) => [
      m[1]!,
      m[2]!.trim(),
    ]),
  );
}

/** Luminans relatif dari `oklch(L C h)` (tanpa alpha) lewat OKLab → sRGB linear. */
function luminance(color: string): number {
  const match = color.match(/^oklch\(([\d.]+) ([\d.]+) ([\d.]+)\)$/);
  if (!match) throw new Error(`Warna harus oklch tanpa alpha: ${color}`);
  const [L, C, h] = match.slice(1).map(Number) as [number, number, number];
  const a = C * Math.cos((h * Math.PI) / 180);
  const b = C * Math.sin((h * Math.PI) / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const clamp = (x: number) => Math.min(1, Math.max(0, x));
  const r = clamp(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s);
  const g = clamp(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s);
  const bl = clamp(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s);
  return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
}

// [teks, latar]; teks biasa wajib ≥ 4.5:1.
const TEXT_PAIRS: [string, string][] = [
  ["foreground", "background"],
  ["card-foreground", "card"],
  ["popover-foreground", "popover"],
  ["primary-foreground", "primary"],
  ["secondary-foreground", "secondary"],
  ["muted-foreground", "background"],
  ["muted-foreground", "muted"],
  ["muted-foreground", "card"],
  ["muted-foreground", "sidebar"],
  ["accent-foreground", "accent"],
  ["destructive", "background"],
  ["success-foreground", "success"],
  ["warning-foreground", "warning"],
  ["danger-foreground", "danger"],
  ["sidebar-foreground", "sidebar"],
  ["sidebar-primary-foreground", "sidebar-primary"],
  ["sidebar-accent-foreground", "sidebar-accent"],
];

// Elemen non-teks (cincin fokus) wajib ≥ 3:1 terhadap latar.
const UI_PAIRS: [string, string][] = [
  ["ring", "background"],
  ["sidebar-ring", "sidebar"],
];

describe.each([
  ["terang", ":root"],
  ["gelap", "\\.dark"],
])("kontras warna tema %s", (_name, selector) => {
  const tokens = tokensOf(selector);

  it.each(TEXT_PAIRS)("%s di atas %s ≥ 4.5:1", (fg, bg) => {
    expect(contrast(tokens[fg]!, tokens[bg]!)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(UI_PAIRS)("%s di atas %s ≥ 3:1", (fg, bg) => {
    expect(contrast(tokens[fg]!, tokens[bg]!)).toBeGreaterThanOrEqual(3);
  });
});
