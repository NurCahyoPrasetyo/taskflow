import { describe, expect, it } from "vitest";
import { isPublicPath, loginPathFor, safeRedirectPath } from "./routes";

describe("isPublicPath", () => {
  it.each(["/", "/login", "/register", "/invite/abc"])(
    "%s bisa dibuka tanpa login",
    (path) => {
      expect(isPublicPath(path)).toBe(true);
    },
  );

  it.each(["/today", "/projects/web", "/loginx", "/settings/members"])(
    "%s butuh login",
    (path) => {
      expect(isPublicPath(path)).toBe(false);
    },
  );
});

describe("safeRedirectPath", () => {
  it("menerima path internal aplikasi", () => {
    expect(safeRedirectPath("/projects/web?tab=board")).toBe(
      "/projects/web?tab=board",
    );
  });

  it.each([
    undefined,
    "https://jahat.com",
    "//jahat.com",
    "/\\jahat.com",
    "today",
    "/login",
  ])("mengganti %s dengan halaman Hari Ini", (next) => {
    expect(safeRedirectPath(next)).toBe("/today");
  });
});

it("loginPathFor menyimpan tujuan awal", () => {
  expect(loginPathFor("/projects/web?tab=board")).toBe(
    "/login?next=%2Fprojects%2Fweb%3Ftab%3Dboard",
  );
});
