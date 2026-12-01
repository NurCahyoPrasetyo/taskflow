import { expect, test } from "@playwright/test";
import {
  AFTER_SAVE,
  createWorkspaceAndSkip,
  E2E_PASSWORD,
  registerUser,
} from "./helpers";

// Butuh database dev (DATABASE_URL di .env.local). User dan workspace e2e (beserta log
// aktivitasnya) dihapus di global-teardown.ts.

test("ubah nama workspace, keluar, lalu masuk tercatat di Aktivitas", async ({
  page,
}) => {
  const email = await registerUser(page, {
    name: "Fajar Aktivitas",
    prefix: "activity",
  });
  await createWorkspaceAndSkip(page, "Studio Fajar");

  await page.goto("/settings");
  await page.getByLabel("Nama workspace").fill("Studio Fajar Jaya");
  await page.getByRole("button", { name: "Simpan" }).click();
  await expect(page.getByRole("status")).toHaveText(
    "Nama workspace disimpan.",
    AFTER_SAVE,
  );

  const renamed =
    'Fajar Aktivitas mengubah nama workspace dari "Studio Fajar" menjadi "Studio Fajar Jaya"';
  // Riwayat di Pengaturan ikut diperbarui.
  await expect(
    page.getByRole("region", { name: "Riwayat workspace" }).getByText(renamed),
  ).toBeVisible(AFTER_SAVE);

  await page.getByRole("button", { name: "Menu akun" }).click();
  await page.getByRole("menuitem", { name: "Keluar" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Kata sandi").fill(E2E_PASSWORD);
  await page.getByRole("button", { name: "Masuk" }).click();
  await expect(page).toHaveURL(/\/today$/, AFTER_SAVE);

  // Halaman sebelumnya (Pengaturan) tetap tersimpan tersembunyi oleh Next.js, jadi teks
  // yang sama bisa ada dua kali; hanya yang terlihat yang dihitung.
  const shown = (text: string) =>
    page.getByText(text).filter({ visible: true });
  await page
    .getByRole("navigation", { name: "Menu utama" })
    .getByRole("link", { name: "Aktivitas" })
    .click();
  await expect(page).toHaveURL(/\/activity$/);
  await expect(
    page.getByRole("heading", { level: 1, name: "Aktivitas" }),
  ).toBeVisible();

  await expect(shown(renamed)).toBeVisible();
  await expect(
    shown('Fajar Aktivitas membuat workspace "Studio Fajar"'),
  ).toBeVisible();
  await expect(shown("Fajar Aktivitas keluar")).toBeVisible();
  await expect(shown("Fajar Aktivitas masuk")).toBeVisible();

  // Filter aksi "Masuk" hanya menyisakan catatan masuk.
  await page.getByLabel("Aksi").selectOption("logged_in");
  await page.getByRole("button", { name: "Terapkan" }).click();
  await expect(page).toHaveURL(/action=logged_in/);
  await expect(shown("Fajar Aktivitas masuk")).toBeVisible();
  await expect(shown(renamed)).toBeHidden();

  // Tidak ada aktivitas di masa depan.
  await page.getByLabel("Dari tanggal").fill("2099-01-01");
  await page.getByRole("button", { name: "Terapkan" }).click();
  await expect(shown("Tidak ada yang cocok")).toBeVisible();

  await page.getByRole("link", { name: "Hapus filter" }).click();
  await expect(page).toHaveURL(/\/activity$/);
  await expect(page.getByLabel("Aksi")).toHaveValue("");
  await expect(shown(renamed)).toBeVisible();
});
