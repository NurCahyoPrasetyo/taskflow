import { expect, test } from "@playwright/test";
import { AFTER_SAVE, registerAndOpenApp } from "./helpers";

// Butuh database dev (DATABASE_URL di .env.local). User dan workspace e2e (beserta client dan
// log aktivitasnya) dihapus di global-teardown.ts.

test("tambah, ubah, lalu nonaktifkan client; semuanya tercatat", async ({
  page,
}) => {
  test.slow();
  await registerAndOpenApp(page, { name: "Joko Client", prefix: "client" });

  await page.getByRole("link", { name: "Client" }).first().click();
  await expect(page).toHaveURL(/\/clients$/);
  await expect(page.getByText("Belum ada client")).toBeVisible();

  // Tambah lewat panel samping.
  await page.getByRole("button", { name: "Tambah client" }).click();
  const panel = page.getByRole("dialog", { name: "Tambah client" });
  await panel.getByLabel("Nama client").fill("PT Nusantara Digital");
  await panel.getByLabel("Kode singkat (boleh dikosongkan)").fill("nusa");
  await panel.getByLabel("Nama PIC").fill("Budi");
  await panel.getByLabel("Email").fill("budi@nusantara.id");
  await panel.getByText("Hijau").click();
  await panel.getByRole("button", { name: "Tambah client" }).click();
  await expect(panel).toBeHidden(AFTER_SAVE);
  await expect(
    page.getByText('Client "PT Nusantara Digital" (NUSA) ditambahkan.'),
  ).toBeVisible();

  const table = page.getByRole("table", { name: "Daftar client" });
  const row = table.getByRole("row", { name: /PT Nusantara Digital/ });
  await expect(row.getByText("NUSA", { exact: true })).toBeVisible();
  await expect(row.getByText("Budi", { exact: true })).toBeVisible();
  await expect(row.getByText("Aktif", { exact: true })).toBeVisible();

  // Kode yang sama ditolak.
  await page.getByRole("button", { name: "Tambah client" }).click();
  await panel.getByLabel("Nama client").fill("Nusa Lain");
  await panel.getByLabel("Kode singkat (boleh dikosongkan)").fill("NUSA");
  await panel.getByRole("button", { name: "Tambah client" }).click();
  await expect(
    panel.getByText("Kode ini sudah dipakai client lain."),
  ).toBeVisible(AFTER_SAVE);
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();

  // Ubah dari tabel.
  await row.getByRole("button", { name: "Ubah PT Nusantara Digital" }).click();
  const editPanel = page.getByRole("dialog", {
    name: "Ubah PT Nusantara Digital",
  });
  await expect(editPanel.getByLabel("Nama PIC")).toHaveValue("Budi");
  await editPanel.getByLabel("Nama PIC").fill("Sari");
  await editPanel.getByLabel("Telepon").fill("0812-3456-7890");
  await editPanel.getByRole("button", { name: "Simpan perubahan" }).click();
  await expect(editPanel).toBeHidden(AFTER_SAVE);
  await expect(row.getByText("Sari", { exact: true })).toBeVisible(AFTER_SAVE);

  // Pencarian memakai nama PIC.
  await page.getByRole("searchbox", { name: "Cari client" }).fill("sari");
  await page.getByRole("button", { name: "Terapkan" }).click();
  await expect(page).toHaveURL(/search=sari/);
  await expect(row).toBeVisible();

  // Detail → nonaktifkan.
  await row.getByRole("link", { name: "PT Nusantara Digital" }).click();
  await expect(
    page.getByRole("heading", { name: "PT Nusantara Digital" }),
  ).toBeVisible(AFTER_SAVE);
  await expect(page.getByText("0812-3456-7890", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Nonaktifkan" }).click();
  await expect(page.getByText("Client dinonaktifkan.")).toBeVisible(AFTER_SAVE);
  await expect(
    page.getByRole("button", { name: "Aktifkan lagi" }),
  ).toBeVisible();

  // Tab Riwayat di detail client.
  await page.getByRole("tab", { name: "Riwayat" }).click();
  const history = page.getByRole("tabpanel", { name: "Riwayat" });
  for (const text of [
    'Joko Client menambahkan client "PT Nusantara Digital"',
    'Joko Client mengubah client "PT Nusantara Digital"',
    'Joko Client menonaktifkan client "PT Nusantara Digital"',
  ]) {
    await expect(history.getByText(text)).toBeVisible();
  }

  // Filter Nonaktif di tabel.
  await page.goto("/clients?status=active");
  await expect(page.getByText("Tidak ada yang cocok")).toBeVisible();
  await page.goto("/clients?status=inactive");
  await expect(row.getByText("Nonaktif", { exact: true })).toBeVisible();

  await page.goto("/activity?entityType=client");
  await expect(
    page.getByText('Joko Client menonaktifkan client "PT Nusantara Digital"'),
  ).toBeVisible();
});

test("hapus client lalu urungkan", async ({ page }) => {
  await registerAndOpenApp(page, { name: "Lina Client", prefix: "client-del" });
  await page.goto("/clients");

  await page.getByRole("button", { name: "Tambah client" }).click();
  const panel = page.getByRole("dialog", { name: "Tambah client" });
  await panel.getByLabel("Nama client").fill("Sarfat Ranch");
  await panel.getByRole("button", { name: "Tambah client" }).click();
  await expect(panel).toBeHidden(AFTER_SAVE);

  await page.getByRole("link", { name: "Sarfat Ranch" }).click();
  await page.getByRole("button", { name: "Hapus" }).click();
  await expect(page).toHaveURL(/\/clients$/, AFTER_SAVE);
  await expect(page.getByText('Client "Sarfat Ranch" dihapus.')).toBeVisible();
  await expect(page.getByText("Belum ada client")).toBeVisible(AFTER_SAVE);

  await page.getByRole("button", { name: "Urungkan" }).click();
  await expect(page.getByText("Client dipulihkan.")).toBeVisible(AFTER_SAVE);
  await expect(
    page
      .getByRole("table", { name: "Daftar client" })
      .getByRole("link", { name: "Sarfat Ranch" }),
  ).toBeVisible(AFTER_SAVE);
});
