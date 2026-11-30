import { expect, test, type Page } from "@playwright/test";
import packageJson from "../../package.json";
import { E2E_EMAIL_DOMAIN } from "./e2e-users";

// Butuh database dev (DATABASE_URL di .env.local). User e2e dihapus di global-teardown.ts.
async function registerAndOpenApp(page: Page) {
  const email = `e2e-shell-${Date.now()}-${test.info().workerIndex}@${E2E_EMAIL_DOMAIN}`;
  await page.goto("/register");
  await page.getByLabel("Nama").fill("Sari Shell");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Kata sandi").fill("rahasia-e2e-123");
  await page.getByRole("button", { name: "Daftar" }).click();
  await expect(page).toHaveURL(/\/today$/);
}

test("sidebar, footer versi, dan ganti tema", async ({ page }) => {
  await registerAndOpenApp(page);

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
    await registerAndOpenApp(page);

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
