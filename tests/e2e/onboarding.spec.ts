import { expect, test } from "@playwright/test";
import { AFTER_SAVE, createWorkspaceAndSkip, registerUser } from "./helpers";

// Butuh database dev (DATABASE_URL di .env.local). User dan workspace e2e dihapus di
// global-teardown.ts.

test("user baru menyelesaikan onboarding 3 langkah dan berakhir di Hari Ini", async ({
  page,
}) => {
  await registerUser(page, { name: "Dewi Onboarding", prefix: "onboard" });

  // Belum punya workspace: halaman aplikasi mengarah kembali ke onboarding.
  await page.goto("/today");
  await expect(page).toHaveURL(/\/onboarding$/);
  await expect(
    page.getByRole("list", { name: "Langkah 1 dari 3" }),
  ).toBeVisible();

  await page.getByRole("button", { name: "Lanjut" }).click();
  await expect(page.getByText("Nama workspace wajib diisi.")).toBeVisible();

  await page.getByLabel("Nama workspace").fill("Studio Dewi");
  await page.getByRole("button", { name: "Lanjut" }).click();
  await expect(page).toHaveURL(/\/onboarding\/client$/, AFTER_SAVE);
  await expect(
    page.getByRole("list", { name: "Langkah 2 dari 3" }),
  ).toBeVisible();

  await page.getByLabel("Nama client").fill("PT Nusantara Digital");
  await page.getByRole("button", { name: "Lanjut" }).click();
  await expect(page).toHaveURL(/\/onboarding\/project\?client=/, AFTER_SAVE);
  await expect(
    page.getByRole("list", { name: "Langkah 3 dari 3" }),
  ).toBeVisible();

  await page.getByLabel("Nama project").fill("Website Company Profile");
  await page
    .getByLabel("Tugas pertama (boleh dikosongkan)")
    .fill("Kumpulkan materi dari client");
  await page.getByRole("button", { name: "Selesai" }).click();

  await expect(page).toHaveURL(/\/today$/, AFTER_SAVE);
  await expect(
    page.getByRole("heading", { level: 1, name: "Hari Ini" }),
  ).toBeVisible();
  await expect(page.getByTestId("workspace-name")).toHaveText("Studio Dewi");

  // Onboarding tidak bisa diulang setelah punya workspace.
  await page.goto("/onboarding");
  await expect(page).toHaveURL(/\/today$/);
});

test("langkah client bisa dilewati, nama workspace diubah di Pengaturan", async ({
  page,
}) => {
  await registerUser(page, { name: "Eko Lewati", prefix: "skip" });
  await createWorkspaceAndSkip(page, "Tim Eko");
  await expect(page.getByTestId("workspace-name")).toHaveText("Tim Eko");

  await page
    .getByRole("navigation", { name: "Menu utama" })
    .getByRole("link", { name: "Pengaturan" })
    .click();
  await expect(page).toHaveURL(/\/settings$/);

  const name = page.getByLabel("Nama workspace");
  await expect(name).toHaveValue("Tim Eko");
  await name.fill("");
  await page.getByRole("button", { name: "Simpan" }).click();
  await expect(page.getByText("Nama workspace wajib diisi.")).toBeVisible();

  await name.fill("Tim Eko Jaya");
  await page.getByRole("button", { name: "Simpan" }).click();
  await expect(page.getByRole("status")).toHaveText(
    "Nama workspace disimpan.",
    AFTER_SAVE,
  );
  await expect(page.getByTestId("workspace-name")).toHaveText("Tim Eko Jaya");

  await page.reload();
  await expect(page.getByLabel("Nama workspace")).toHaveValue("Tim Eko Jaya");
});
