import { describe, expect, it } from "vitest";
import {
  clientCodeCandidate,
  clientCodeFromName,
  isClientCode,
  normalizeClientCode,
} from "./client-code";

describe("kode client", () => {
  it("menerima huruf besar dan angka 2–10 karakter", () => {
    expect(isClientCode("NUSA")).toBe(true);
    expect(isClientCode("A1")).toBe(true);
    expect(isClientCode("N")).toBe(false);
    expect(isClientCode("nusa")).toBe(false);
    expect(isClientCode("NU SA")).toBe(false);
    expect(isClientCode("ABCDEFGHIJK")).toBe(false);
  });

  it("menormalkan ketikan pengguna", () => {
    expect(normalizeClientCode("  nusa ")).toBe("NUSA");
  });

  it("dibuat dari kata utama nama, tanpa bentuk badan usaha", () => {
    expect(clientCodeFromName("PT Nusantara Digital")).toBe("NUSA");
    expect(clientCodeFromName("cv. Maju Jaya")).toBe("MAJU");
    expect(clientCodeFromName("Internal")).toBe("INTE");
    expect(clientCodeFromName("Ébène")).toBe("EBEN");
  });

  it("memakai kode cadangan bila nama terlalu pendek", () => {
    expect(clientCodeFromName("X")).toBe("CLIENT");
    expect(clientCodeFromName("🚀")).toBe("CLIENT");
  });

  it("menambahkan angka bila kode bentrok, tetap maksimal 10 karakter", () => {
    expect(clientCodeCandidate("NUSA", 1)).toBe("NUSA");
    expect(clientCodeCandidate("NUSA", 2)).toBe("NUSA2");
    expect(clientCodeCandidate("ABCDEFGHIJ", 12)).toBe("ABCDEFGH12");
  });
});
