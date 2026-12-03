import { expect, test } from "@playwright/test";
import { AFTER_SAVE, registerUser } from "./helpers";

// Butuh database dev (DATABASE_URL di .env.local). User dan workspace e2e (beserta client,
// project, tugas, label, dan log aktivitasnya) dihapus di global-teardown.ts.

test("buat tugas → ubah status → selesai → hapus → urungkan", async ({
  page,
}) => {
  test.slow();
  await registerUser(page, { name: "Tari Tugas", prefix: "task" });

  // Onboarding: workspace, client, dan project (tanpa tugas pertama).
  await page.getByLabel("Nama workspace").fill("Studio Tari");
  await page.getByRole("button", { name: "Lanjut" }).click();
  await expect(page).toHaveURL(/\/onboarding\/client$/, AFTER_SAVE);
  await page.getByLabel("Nama client").fill("PT Boss");
  await page.getByRole("button", { name: "Lanjut" }).click();
  await expect(page).toHaveURL(/\/onboarding\/project\?client=/, AFTER_SAVE);
  await page.getByLabel("Nama project").fill("Katalog Tari");
  await page.getByRole("button", { name: "Selesai" }).click();
  await expect(page).toHaveURL(/\/today$/, AFTER_SAVE);

  // Label dibuat di Pengaturan → Label.
  await page.goto("/settings/labels");
  await page.getByLabel("Nama label baru").fill("bug");
  await page.getByRole("button", { name: "Tambah label" }).click();
  await expect(page.getByText('Label "bug" ditambahkan.')).toBeVisible(
    AFTER_SAVE,
  );

  // Tambah tugas dari halaman project.
  await page.goto("/projects/katalog-tari");
  await expect(page.getByText("Belum ada tugas")).toBeVisible(AFTER_SAVE);
  await page.getByRole("button", { name: "Tambah tugas" }).click();
  const addPanel = page.getByRole("dialog", { name: "Tambah tugas" });
  await addPanel.getByLabel("Judul tugas").fill("Fix PDF");
  await addPanel.getByLabel("Prioritas").selectOption("1");
  await addPanel.getByRole("button", { name: "Tambah tugas" }).click();
  await expect(addPanel).toBeHidden(AFTER_SAVE);
  const list = page.getByRole("list", { name: "Daftar tugas" });
  await expect(list.getByRole("link", { name: "Fix PDF" })).toBeVisible(
    AFTER_SAVE,
  );

  // Panel detail lewat ?task=<id>.
  await list.getByRole("link", { name: "Fix PDF" }).click();
  await expect(page).toHaveURL(/\?task=/);
  const panel = page.getByRole("dialog", { name: "Fix PDF" });
  await expect(panel).toBeVisible(AFTER_SAVE);
  const status = panel.locator("[data-status]").first();
  await expect(status).toHaveAttribute("data-status", "todo");

  // Belum mulai → Dikerjakan, lalu urungkan, lalu Dikerjakan lagi → Selesai.
  await panel.getByLabel("Status").selectOption("in_progress");
  await expect(status).toHaveAttribute(
    "data-status",
    "in_progress",
    AFTER_SAVE,
  );
  await page.getByRole("button", { name: "Urungkan" }).click();
  await expect(status).toHaveAttribute("data-status", "todo", AFTER_SAVE);
  await panel.getByLabel("Status").selectOption("in_progress");
  await expect(status).toHaveAttribute(
    "data-status",
    "in_progress",
    AFTER_SAVE,
  );
  await panel.getByLabel("Status").selectOption("done");
  await expect(status).toHaveAttribute("data-status", "done", AFTER_SAVE);
  // Tugas Selesai tidak bisa langsung Tertahan.
  await expect(
    panel.getByLabel("Status").locator('option[value="blocked"]'),
  ).toBeDisabled();

  // Label dan checklist.
  await panel.getByRole("checkbox", { name: "bug" }).check();
  await panel.getByRole("button", { name: "Simpan perubahan" }).click();
  await expect(panel.getByText("Tugas disimpan.")).toBeVisible(AFTER_SAVE);
  await panel.getByRole("tab", { name: /Checklist/ }).click();
  await panel.getByLabel("Poin baru").fill("Tulis test");
  await panel.getByRole("button", { name: "Tambah poin" }).click();
  await panel.getByRole("checkbox", { name: "Tulis test" }).check();
  await expect(panel.getByText("1 dari 1 poin selesai.")).toBeVisible(
    AFTER_SAVE,
  );

  // Setiap pindah status tercatat di Riwayat.
  await panel.getByRole("tab", { name: "Riwayat" }).click();
  await expect(
    panel.getByText(
      'Tari Tugas memindahkan "Fix PDF" dari Dikerjakan ke Selesai',
    ),
  ).toBeVisible(AFTER_SAVE);
  await expect(
    panel.getByText(
      'Tari Tugas memindahkan "Fix PDF" dari Dikerjakan ke Belum mulai',
    ),
  ).toBeVisible();

  // Hapus → panel tertutup, tugas hilang → Urungkan → tugas kembali.
  await panel.getByRole("button", { name: "Hapus tugas" }).click();
  await expect(panel).toBeHidden(AFTER_SAVE);
  await expect(page).not.toHaveURL(/\?task=/);
  await expect(page.getByText('Tugas "Fix PDF" dihapus.')).toBeVisible();
  await expect(page.getByText("Belum ada tugas")).toBeVisible(AFTER_SAVE);
  await page.getByRole("button", { name: "Urungkan" }).click();
  await expect(page.getByText('Tugas "Fix PDF" dipulihkan.')).toBeVisible(
    AFTER_SAVE,
  );
  const restored = page
    .getByRole("list", { name: "Daftar tugas" })
    .getByRole("listitem")
    .filter({ hasText: "Fix PDF" });
  await expect(restored).toBeVisible(AFTER_SAVE);
  await expect(restored.locator("[data-status]")).toHaveAttribute(
    "data-status",
    "done",
  );
  await expect(restored.getByText("bug")).toBeVisible();
  await expect(restored.getByText("1/1")).toBeVisible();
});
