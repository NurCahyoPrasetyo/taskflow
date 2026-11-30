import { expect, test } from "@playwright/test";

test("halaman awal tampil", async ({ page }) => {
  await page.goto("/");

  await expect(page).toHaveTitle(/TaskFlow/);
  await expect(
    page.getByRole("heading", { level: 1, name: "TaskFlow" }),
  ).toBeVisible();
});
