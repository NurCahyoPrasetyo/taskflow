import { describe, expect, it } from "vitest";
import { compareVersions, hasUnseenVersion, isAppVersion } from "./app-version";

describe("compareVersions", () => {
  it("membandingkan per angka, bukan per huruf", () => {
    expect(compareVersions("0.10.0", "0.9.0")).toBeGreaterThan(0);
    expect(compareVersions("0.9.0", "0.10.0")).toBeLessThan(0);
    expect(compareVersions("1.0.0", "0.23.9")).toBeGreaterThan(0);
    expect(compareVersions("0.5.1", "0.5.0")).toBeGreaterThan(0);
    expect(compareVersions("0.5.0", "0.5.0")).toBe(0);
  });

  it("menolak format yang bukan MAJOR.MINOR.PATCH", () => {
    expect(() => compareVersions("0.5", "0.5.0")).toThrow(TypeError);
    expect(() => compareVersions("0.5.0", "v0.5.0")).toThrow(TypeError);
  });
});

describe("isAppVersion", () => {
  it("hanya menerima tiga angka tanpa nol di depan", () => {
    expect(isAppVersion("0.5.0")).toBe(true);
    expect(isAppVersion("12.0.31")).toBe(true);
    expect(isAppVersion("0.05.0")).toBe(false);
    expect(isAppVersion("0.5.0-beta")).toBe(false);
    expect(isAppVersion("")).toBe(false);
  });
});

describe("hasUnseenVersion", () => {
  it("benar bila user belum pernah membuka What's New", () => {
    expect(hasUnseenVersion("0.5.0", null)).toBe(true);
  });

  it("benar hanya bila versi terbaru lebih baru dari yang sudah dibaca", () => {
    expect(hasUnseenVersion("0.5.0", "0.4.0")).toBe(true);
    expect(hasUnseenVersion("0.10.0", "0.9.0")).toBe(true);
    expect(hasUnseenVersion("0.5.0", "0.5.0")).toBe(false);
    expect(hasUnseenVersion("0.5.0", "0.6.0")).toBe(false);
  });

  it("nilai tersimpan yang rusak dianggap belum membaca", () => {
    expect(hasUnseenVersion("0.5.0", "abc")).toBe(true);
  });
});
