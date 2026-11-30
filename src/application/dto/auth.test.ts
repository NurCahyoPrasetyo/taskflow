import { describe, expect, it } from "vitest";
import { signInSchema, signUpSchema } from "./auth";

describe("skema daftar & masuk", () => {
  it("merapikan email menjadi huruf kecil tanpa spasi", () => {
    const data = signInSchema.parse({
      email: "  Budi@Contoh.COM ",
      password: "rahasia",
    });

    expect(data.email).toBe("budi@contoh.com");
  });

  it("menolak email dengan format salah", () => {
    const result = signInSchema.safeParse({ email: "budi", password: "x" });

    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toMatch(/Format email/);
  });

  it("meminta kata sandi minimal 8 karakter saat daftar", () => {
    const result = signUpSchema.safeParse({
      name: "Budi",
      email: "budi@contoh.com",
      password: "pendek",
    });

    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.path).toEqual(["password"]);
    expect(result.error?.issues[0]?.message).toBe(
      "Kata sandi minimal 8 karakter.",
    );
  });

  it("menolak nama kosong", () => {
    const result = signUpSchema.safeParse({
      name: "   ",
      email: "budi@contoh.com",
      password: "rahasia123",
    });

    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe("Nama wajib diisi.");
  });
});
