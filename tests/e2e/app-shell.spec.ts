import { expect, test } from "@playwright/test";
import packageJson from "../../package.json";
import { registerAndOpenApp } from "./helpers";

// Butuh database dev (DATABASE_URL di .env.local). User e2e dihapus di global-teardown.ts.
const user = { name: "Sari Shell", prefix: "shell" };

test("sidebar, footer versi, dan ganti tema", async ({ page }) => {
  await registerAndOpenApp(page, user);

  const nav = page.getByRole("navigation", { name: "Menu utama" });
  await expect(nav.getByRole("link", { name: "Hari Ini" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await expect(page.getByRole("contentinfo")).toContainText(
    `TaskFlow versi ${packageJson.version}`,
  );

  await nav.getByRole("link", { name: "Kalender" }).click();
  await expect(page).toHaveURL(/\/calendar$/);
  await expect(
    page.getByRole("heading", { level: 1, name: "Kalender" }),
  ).toBeVisible();
  await expect(nav.getByRole("link", { name: "Kalender" })).toHaveAttribute(
    "aria-current",
    "page",
  );

  await page.getByRole("button", { name: "Menu akun" }).click();
  await page.getByRole("menuitemradio", { name: "Gelap" }).click();
  await expect(page.locator("html")).toHaveClass(/\bdark\b/);

  await page.reload();
  await expect(page.locator("html")).toHaveClass(/\bdark\b/);

  await page.getByRole("button", { name: "Menu akun" }).click();
  await page.getByRole("menuitemradio", { name: "Terang" }).click();
  await expect(page.locator("html")).not.toHaveClass(/\bdark\b/);
});

test.describe("di HP", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("menu dibuka dari tombol dan tertutup setelah memilih", async ({
    page,
  }) => {
    await registerAndOpenApp(page, user);

    await expect(
      page.getByRole("navigation", { name: "Menu utama" }),
    ).toBeHidden();

    await page.getByRole("button", { name: "Buka menu" }).click();
    const drawer = page.getByRole("dialog", { name: "Menu" });
    await drawer.getByRole("link", { name: "Laporan" }).click();

    await expect(page).toHaveURL(/\/reports$/);
    await expect(drawer).toBeHidden();
    await expect(
      page.getByRole("heading", { level: 1, name: "Laporan" }),
    ).toBeVisible();
  });
});
