import { describe, expect, it } from "vitest";
import { SLUG_MAX_LENGTH, slugCandidate, slugify } from "./slug";

describe("slugify", () => {
  it("membuat slug huruf kecil dengan tanda minus", () => {
    expect(slugify("Studio Kreatif  Nusantara!", "x")).toBe(
      "studio-kreatif-nusantara",
    );
  });

  it("mengganti huruf beraksen dan membuang tanda baca di ujung", () => {
    expect(slugify("  Café Ñusa & Co. ", "x")).toBe("cafe-nusa-co");
  });

  it("memakai fallback bila tidak ada huruf atau angka", () => {
    expect(slugify("🚀🚀", "workspace")).toBe("workspace");
  });

  it("memotong slug yang terlalu panjang tanpa minus di ujung", () => {
    const slug = slugify(`${"a".repeat(SLUG_MAX_LENGTH - 1)} b`, "x");
    expect(slug.length).toBeLessThanOrEqual(SLUG_MAX_LENGTH);
    expect(slug.endsWith("-")).toBe(false);
  });
});

describe("slugCandidate", () => {
  it("menambahkan angka mulai percobaan kedua", () => {
    expect(slugCandidate("studio", 1)).toBe("studio");
    expect(slugCandidate("studio", 2)).toBe("studio-2");
  });

  it("tetap dalam batas panjang", () => {
    const base = "a".repeat(SLUG_MAX_LENGTH);
    expect(slugCandidate(base, 12)).toHaveLength(SLUG_MAX_LENGTH);
    expect(slugCandidate(base, 12).endsWith("-12")).toBe(true);
  });
});
