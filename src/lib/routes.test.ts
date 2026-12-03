import { describe, expect, it } from "vitest";
import {
  invitePath,
  isInvitePath,
  isPublicPath,
  loginPathFor,
  projectSlugOf,
  safeRedirectPath,
  taskPath,
} from "./routes";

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

  it("menerima halaman undangan agar bisa kembali bergabung setelah masuk", () => {
    expect(safeRedirectPath("/invite/abc_DEF-123")).toBe("/invite/abc_DEF-123");
  });

  it.each([
    undefined,
    "/invite/abc/../today",
    "/invite/",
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

describe("isInvitePath", () => {
  it("hanya menerima /invite/<token> yang utuh", () => {
    expect(isInvitePath(invitePath("abc_DEF-123"))).toBe(true);
    for (const value of [
      "/invite/",
      "/invite/a/b",
      "/invite/a?x=1",
      "https://jahat.com/invite/a",
      null,
    ]) {
      expect(isInvitePath(value)).toBe(false);
    }
  });
});

describe("projectSlugOf", () => {
  it("membaca slug dari halaman project", () => {
    expect(projectSlugOf("/projects/boss-catalog")).toBe("boss-catalog");
    expect(projectSlugOf("/projects/boss-catalog/board")).toBe("boss-catalog");
  });

  it("null di halaman lain", () => {
    expect(projectSlugOf("/projects")).toBeNull();
    expect(projectSlugOf("/today")).toBeNull();
    expect(projectSlugOf("/projects/%E0%A4%A")).toBeNull();
  });
});

it("taskPath membuka panel detail tugas di halaman project", () => {
  expect(taskPath("boss-catalog", "t-1")).toBe(
    "/projects/boss-catalog?task=t-1",
  );
});
