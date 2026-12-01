import { describe, expect, it } from "vitest";
import { normalizeProjectAlias, parseProjectAliases } from "./project-alias";

describe("normalizeProjectAlias", () => {
  it("huruf kecil dan spasi dirapikan", () => {
    expect(normalizeProjectAlias("  BOSS   Catalog ")).toBe("boss catalog");
    expect(normalizeProjectAlias("Procure-SIG")).toBe("procure-sig");
  });

  it("penulisan berbeda huruf besar/kecil menjadi alias yang sama", () => {
    expect(normalizeProjectAlias("Boos")).toBe(normalizeProjectAlias("bOOS"));
  });
});

describe("parseProjectAliases", () => {
  it("dipisah koma atau baris baru; kosong dan dobel dibuang", () => {
    expect(
      parseProjectAliases("Boos, BOSS ,, boss\nBoss-category\n  "),
    ).toEqual(["boos", "boss", "boss-category"]);
  });

  it("teks kosong = tanpa alias", () => {
    expect(parseProjectAliases("")).toEqual([]);
    expect(parseProjectAliases(" , \n")).toEqual([]);
  });
});
