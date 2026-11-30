import { describe, expect, it } from "vitest";
import packageJson from "../../package.json";
import { whatsNew } from "./whats-new";

const toNumbers = (version: string) => version.split(".").map(Number);

const compareVersions = (a: string, b: string) => {
  const [x, y] = [toNumbers(a), toNumbers(b)];
  for (let i = 0; i < 3; i++) {
    if (x[i] !== y[i]) return (x[i] ?? 0) - (y[i] ?? 0);
  }
  return 0;
};

describe("whatsNew", () => {
  it("entri terbaru di atas dan tidak melebihi versi aplikasi", () => {
    const versions = whatsNew.map((entry) => entry.version);

    for (let i = 1; i < versions.length; i++) {
      expect(compareVersions(versions[i - 1]!, versions[i]!)).toBeGreaterThan(
        0,
      );
    }
    expect(
      compareVersions(versions[0]!, packageJson.version),
    ).toBeLessThanOrEqual(0);
  });

  it("setiap entri punya 1-5 poin dan tanggal YYYY-MM-DD", () => {
    for (const entry of whatsNew) {
      expect(entry.items.length).toBeGreaterThan(0);
      expect(entry.items.length).toBeLessThanOrEqual(5);
      expect(entry.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });
});
