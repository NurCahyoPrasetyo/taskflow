import { expect, test } from "@playwright/test";
import { latestWhatsNewVersion } from "../../src/content/whats-new";
import { registerAndOpenApp } from "./helpers";

// Butuh database dev (DATABASE_URL di .env.local). User e2e dihapus di global-teardown.ts.
test("badge What's New hilang setelah halamannya dibuka", async ({ page }) => {
  await registerAndOpenApp(page, { name: "Rina Kabar", prefix: "news" });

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
