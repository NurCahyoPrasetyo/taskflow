import { expect, test } from "@playwright/test";
import { latestWhatsNewVersion } from "../../src/content/whats-new";
import { E2E_EMAIL_DOMAIN } from "./e2e-users";

// Butuh database dev (DATABASE_URL di .env.local). User e2e dihapus di global-teardown.ts.
test("badge What's New hilang setelah halamannya dibuka", async ({ page }) => {
  const email = `e2e-news-${Date.now()}-${test.info().workerIndex}@${E2E_EMAIL_DOMAIN}`;
  await page.goto("/register");
  await page.getByLabel("Nama").fill("Rina Kabar");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Kata sandi").fill("rahasia-e2e-123");
  await page.getByRole("button", { name: "Daftar" }).click();
  await expect(page).toHaveURL(/\/today$/);

  const nav = page.getByRole("navigation", { name: "Menu utama" });
  const badge = nav.getByTestId("whats-new-badge");
  await expect(badge).toBeVisible();

  await nav.getByRole("link", { name: /What's New/ }).click();
  await expect(page).toHaveURL(/\/whats-new$/);
  await expect(
    page.getByRole("heading", { level: 1, name: "What's New" }),
  ).toBeVisible();
  const main = page.getByRole("main");
  await expect(
    main.getByText(`Versi ${latestWhatsNewVersion} ·`, { exact: false }),
  ).toBeVisible();
  await expect(main.getByText("Versi 0.1.0 ·", { exact: false })).toBeVisible();

  await expect(badge).toBeHidden();

  await nav.getByRole("link", { name: "Hari Ini" }).click();
  await expect(page).toHaveURL(/\/today$/);
  await page.reload();
  await expect(nav.getByRole("link", { name: "Hari Ini" })).toBeVisible();
  await expect(badge).toBeHidden();
});
