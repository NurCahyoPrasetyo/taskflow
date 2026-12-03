import { describe, expect, it } from "vitest";
import {
  parseQuickAdd,
  parseQuickAddDate,
  quickAddTitle,
  type QuickAddProjectRef,
} from "./quick-add";

const TODAY = "2026-12-03";

const projects: QuickAddProjectRef[] = [
  {
    id: "bsc",
    name: "BOSS - catalog",
    slug: "boss-catalog",
    clientCode: "BOSS",
    aliases: ["bsc", "boss catalog"],
  },
  {
    id: "procure",
    name: "Procure-sign",
    slug: "procure-sign",
    clientCode: "SRF",
    aliases: [],
  },
  {
    id: "inventory",
    name: "Inventory-flow",
    slug: "inventory-flow",
    clientCode: "SRF",
    aliases: ["inv"],
  },
];

const parse = (text: string) => parseQuickAdd(text, { today: TODAY, projects });

describe("parseQuickAdd", () => {
  it.each([
    // [teks, judul, projectRef, projectIds, prioritas, label, tenggat]
    [
      "bsc fix pdf spec size !p1 #bug",
      "fix pdf spec size",
      "bsc",
      ["bsc"],
      1,
      ["bug"],
      null,
    ],
    [
      "Perbaiki tombol simpan",
      "Perbaiki tombol simpan",
      null,
      [],
      null,
      [],
      null,
    ],
    ["BSC Fix PDF @besok", "Fix PDF", "BSC", ["bsc"], null, [], "2026-12-04"],
    [
      "boss catalog update harga !p0",
      "update harga",
      "boss catalog",
      ["bsc"],
      0,
      [],
      null,
    ],
    [
      "procure-sign deploy stage",
      "deploy stage",
      "procure-sign",
      ["procure"],
      null,
      [],
      null,
    ],
    [
      "Inventory-flow cek stok",
      "cek stok",
      "Inventory-flow",
      ["inventory"],
      null,
      [],
      null,
    ],
    [
      "srf rapat mingguan",
      "rapat mingguan",
      "srf",
      ["procure", "inventory"],
      null,
      [],
      null,
    ],
    ["boss fix login", "fix login", "boss", ["bsc"], null, [], null],
    [
      "inv cek stok #bug #Deploy #BUG @10-12 !p3",
      "cek stok",
      "inv",
      ["inventory"],
      3,
      ["bug", "Deploy"],
      "2026-12-10",
    ],
    ["  bsc   fix    pdf  ", "fix pdf", "bsc", ["bsc"], null, [], null],
    ["Tutup issue #12 dulu", "Tutup issue #12 dulu", null, [], null, [], null],
    [
      "Kirim laporan ke @rizaldi",
      "Kirim laporan ke @rizaldi",
      null,
      [],
      null,
      [],
      null,
    ],
    [
      "Prioritas !p9 bukan sintaks",
      "Prioritas !p9 bukan sintaks",
      null,
      [],
      null,
      [],
      null,
    ],
    ["Bayar server @31-02", "Bayar server @31-02", null, [], null, [], null],
    ["Rapat !p1 !P0 @besok @lusa", "Rapat", null, [], 0, [], "2026-12-05"],
    ["bsc", "bsc", null, [], null, [], null],
    ["!p1 #bug @besok", "", null, [], 1, ["bug"], "2026-12-04"],
    ["", "", null, [], null, [], null],
    ["Fix bsc layout", "Fix bsc layout", null, [], null, [], null],
    ["Deadline @hari-ini", "Deadline", null, [], null, [], "2026-12-03"],
  ])("%j", (text, title, projectRef, projectIds, priority, labels, dueDate) => {
    expect(parse(text)).toEqual({
      title,
      projectRef,
      projectIds,
      priority,
      labels,
      dueDate,
    });
  });

  it("label yang terlalu panjang tetap menjadi bagian judul", () => {
    const long = `#${"a".repeat(31)}`;
    expect(parse(`Catat ${long}`)).toMatchObject({
      title: `Catat ${long}`,
      labels: [],
    });
  });

  it("tanpa daftar project, kata di depan tetap judul", () => {
    expect(
      parseQuickAdd("bsc fix pdf", { today: TODAY, projects: [] }),
    ).toMatchObject({ title: "bsc fix pdf", projectRef: null, projectIds: [] });
  });
});

describe("parseQuickAddDate", () => {
  it.each([
    ["@besok", "2026-12-04"],
    ["@Besok", "2026-12-04"],
    ["@lusa", "2026-12-05"],
    ["@hariini", "2026-12-03"],
    ["@03-12", "2026-12-03"],
    ["@5-1", "2027-01-05"],
    ["@01/12", "2027-12-01"],
    ["@15-08-2026", "2026-08-15"],
    ["@29-02", "2028-02-29"],
    ["@29-02-2027", null],
    ["@32-01", null],
    ["@rizaldi", null],
    ["besok", null],
  ])("%s → %s", (token, expected) => {
    expect(parseQuickAddDate(token, TODAY)).toBe(expected);
  });

  it("besok di akhir tahun pindah ke tahun berikutnya", () => {
    expect(parseQuickAddDate("@besok", "2026-12-31")).toBe("2027-01-01");
  });
});

describe("quickAddTitle", () => {
  it("memakai judul tanpa kata project bila project yang dipilih cocok", () => {
    const quickAdd = parse("srf rapat mingguan");
    expect(quickAddTitle(quickAdd, "inventory")).toBe("rapat mingguan");
  });

  it("mengembalikan kata di depan bila pengguna memilih project lain", () => {
    const quickAdd = parse("bsc fix pdf");
    expect(quickAddTitle(quickAdd, "procure")).toBe("bsc fix pdf");
  });

  it("teks tanpa project apa adanya", () => {
    expect(quickAddTitle(parse("Rapat"), "bsc")).toBe("Rapat");
  });
});
