import { expect, test } from "@playwright/test";
import { AFTER_SAVE, registerUser } from "./helpers";

// Butuh database dev (DATABASE_URL di .env.local). Data e2e dihapus di global-teardown.ts.

test("quick add: tambah tugas dengan kode client, label, prioritas, dan tenggat", async ({
  page,
}) => {
  test.slow();
  await registerUser(page, { name: "Kiki Kilat", prefix: "quickadd" });

  // Onboarding: client "PT Boss" (kode BOSS) dengan satu project.
  await page.getByLabel("Nama workspace").fill("Studio Kilat");
  await page.getByRole("button", { name: "Lanjut" }).click();
  await expect(page).toHaveURL(/\/onboarding\/client$/, AFTER_SAVE);
  await page.getByLabel("Nama client").fill("PT Boss");
  await page.getByRole("button", { name: "Lanjut" }).click();
  await expect(page).toHaveURL(/\/onboarding\/project\?client=/, AFTER_SAVE);
  await page.getByLabel("Nama project").fill("Katalog Kilat");
  await page.getByRole("button", { name: "Selesai" }).click();
  await expect(page).toHaveURL(/\/today$/, AFTER_SAVE);

  // Shortcut N membawa kursor ke kolom quick add.
  const input = page.getByLabel("Tambah tugas cepat");
  await expect(input).toBeVisible(AFTER_SAVE);
  await page.locator("body").press("n");
  await expect(input).toBeFocused();
  await expect(input).toHaveValue("");

  // Dua interaksi: ketik satu baris, lalu Enter.
  await input.fill("boss Fix PDF !p1 #bug @besok");
  const preview = page.getByTestId("quick-add-preview");
  await expect(preview.getByText("Fix PDF", { exact: true })).toBeVisible();
  await expect(preview.getByText("Katalog Kilat")).toBeVisible();
  await expect(preview.locator("[data-priority='1']")).toBeVisible();
  await expect(preview.getByText("(label baru)")).toBeVisible();
  await input.press("Enter");
  await expect(
    page.getByText('Tugas "Fix PDF" ditambahkan ke Katalog Kilat.'),
  ).toBeVisible(AFTER_SAVE);
  await expect(input).toHaveValue("");

  // Tanpa kata project di luar halaman project: pilih project dulu.
  await input.fill("Catat hasil rapat");
  await input.press("Enter");
  await expect(
    page.getByText("Pilih project untuk tugas ini dulu."),
  ).toBeVisible();
  await page
    .getByLabel("Project", { exact: true })
    .selectOption({ label: "BOSS · Katalog Kilat" });
  await input.press("Enter");
  await expect(
    page.getByText('Tugas "Catat hasil rapat" ditambahkan ke Katalog Kilat.'),
  ).toBeVisible(AFTER_SAVE);

  // Di halaman project, teks tanpa kata project masuk ke project itu.
  await page.goto("/projects/katalog-kilat");
  const list = page.getByRole("list", { name: "Daftar tugas" });
  await expect(list.getByRole("link", { name: "Fix PDF" })).toBeVisible(
    AFTER_SAVE,
  );
  await input.fill("Deploy stage");
  await input.press("Enter");
  await expect(
    page.getByText('Tugas "Deploy stage" ditambahkan ke Katalog Kilat.'),
  ).toBeVisible(AFTER_SAVE);
  await expect(list.getByRole("link", { name: "Deploy stage" })).toBeVisible(
    AFTER_SAVE,
  );

  // Tugas pertama tersimpan dengan prioritas dan label dari teks.
  const fixPdf = list.getByRole("listitem").filter({ hasText: "Fix PDF" });
  await expect(fixPdf.locator("[data-priority='1']")).toBeVisible();
  await expect(fixPdf.getByText("bug")).toBeVisible();
  await expect(
    list.getByRole("link", { name: "Catat hasil rapat" }),
  ).toBeVisible();
});
