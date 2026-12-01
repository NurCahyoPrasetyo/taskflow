import { expect, test } from "@playwright/test";
import { seedMemberWithProjects } from "./db";
import {
  AFTER_SAVE,
  createWorkspaceAndSkip,
  registerAndOpenApp,
  registerUser,
} from "./helpers";

// Butuh database dev (DATABASE_URL di .env.local). User dan workspace e2e (beserta client,
// project, dan log aktivitasnya) dihapus di global-teardown.ts.

test("buat project dari client, alias tidak boleh dobel, ubah alamat, lalu arsipkan", async ({
  page,
}) => {
  test.slow();
  await registerAndOpenApp(page, { name: "Rani Project", prefix: "project" });

  // Client dulu.
  await page.goto("/clients");
  await page.getByRole("button", { name: "Tambah client" }).click();
  const clientPanel = page.getByRole("dialog", { name: "Tambah client" });
  await clientPanel.getByLabel("Nama client").fill("PT Boss");
  await clientPanel.getByLabel("Kode singkat (boleh dikosongkan)").fill("BOSS");
  await clientPanel.getByRole("button", { name: "Tambah client" }).click();
  await expect(clientPanel).toBeHidden(AFTER_SAVE);

  // Tambah project dari detail client; client sudah terpilih.
  await page.getByRole("link", { name: "PT Boss" }).click();
  await expect(page.getByRole("heading", { name: "PT Boss" })).toBeVisible(
    AFTER_SAVE,
  );
  await page.getByRole("button", { name: "Tambah project" }).click();
  const panel = page.getByRole("dialog", { name: "Tambah project" });
  await expect(panel.getByLabel("Client")).toHaveValue(/.+/);
  await panel.getByLabel("Nama project").fill("BOSS - catalog");
  await panel.getByLabel("Nama lain").fill("Boos, BOSS");
  await panel.getByLabel("Link stage").fill("stage.boss.id");
  await panel.getByRole("button", { name: "Tambah project" }).click();
  await expect(panel).toBeHidden(AFTER_SAVE);
  await expect(
    page.getByText('Project "BOSS - catalog" ditambahkan.'),
  ).toBeVisible();

  const clientProjects = page.getByRole("list", { name: "Project client" });
  await clientProjects.getByRole("link", { name: "BOSS - catalog" }).click();
  await expect(page).toHaveURL(/\/projects\/boss-catalog$/, AFTER_SAVE);
  await expect(
    page.getByRole("heading", { name: "BOSS - catalog" }),
  ).toBeVisible();
  await expect(page.getByText("boos", { exact: true })).toBeVisible();
  await expect(page.getByText("boss", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: /^Stage/ })).toHaveAttribute(
    "href",
    "https://stage.boss.id",
  );
  await expect(page.getByRole("tab", { name: "Daftar tugas" })).toBeVisible();
  await expect(page.getByRole("tab", { name: "Board" })).toBeVisible();

  // Alias yang sama dengan beda huruf besar/kecil ditolak.
  await page.goto("/projects");
  await page.getByRole("button", { name: "Tambah project" }).click();
  await panel.getByLabel("Nama project").fill("Katalog Lain");
  await panel.getByLabel("Nama lain").fill("BOOS");
  await panel.getByRole("button", { name: "Tambah project" }).click();
  await expect(
    panel.getByText('Nama lain "boos" sudah dipakai project lain.'),
  ).toBeVisible(AFTER_SAVE);
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();

  // Pencarian memakai alias.
  await page.getByRole("searchbox", { name: "Cari project" }).fill("boos");
  await page.getByRole("button", { name: "Terapkan" }).click();
  await expect(page).toHaveURL(/search=boos/);
  const table = page.getByRole("table", { name: "Daftar project" });
  await table.getByRole("link", { name: "BOSS - catalog" }).click();
  await expect(page).toHaveURL(/\/projects\/boss-catalog$/, AFTER_SAVE);

  // Ubah nama dan alamat → halaman pindah ke alamat baru.
  await page.getByRole("button", { name: "Ubah" }).click();
  const editPanel = page.getByRole("dialog", { name: "Ubah BOSS - catalog" });
  await expect(editPanel.getByLabel("Nama lain")).toHaveValue("boos, boss");
  await editPanel.getByLabel("Nama project").fill("BOSS Catalog");
  await editPanel.getByLabel("Alamat halaman").fill("Boss Katalog");
  await editPanel.getByRole("button", { name: "Simpan perubahan" }).click();
  await expect(editPanel).toBeHidden(AFTER_SAVE);
  await expect(page).toHaveURL(/\/projects\/boss-katalog$/, AFTER_SAVE);
  await expect(page.getByRole("heading", { name: "BOSS Catalog" })).toBeVisible(
    AFTER_SAVE,
  );

  // Arsipkan.
  await page.getByRole("button", { name: "Arsipkan" }).click();
  await expect(page.getByText("Project diarsipkan.")).toBeVisible(AFTER_SAVE);
  await expect(
    page.getByRole("button", { name: "Aktifkan lagi" }),
  ).toBeVisible();

  await page.getByRole("tab", { name: "Riwayat" }).click();
  const history = page.getByRole("tabpanel", { name: "Riwayat" });
  for (const text of [
    'Rani Project membuat project "BOSS - catalog"',
    'Rani Project mengubah project "BOSS Catalog"',
    'Rani Project mengarsipkan project "BOSS Catalog"',
  ]) {
    await expect(history.getByText(text)).toBeVisible();
  }

  // Daftar bawaan hanya project aktif.
  await page.goto("/projects");
  await expect(page.getByText("Belum ada project aktif")).toBeVisible();
  await page.goto("/projects?status=archived");
  await expect(table.getByRole("link", { name: "BOSS Catalog" })).toBeVisible();
});

test("anggota project: Member tanpa Lihat semua project hanya membuka project tempat ia ditambahkan", async ({
  page,
  browser,
}) => {
  test.slow();
  const ownerEmail = await registerUser(page, {
    name: "Tari Owner",
    prefix: "pm-owner",
  });
  await createWorkspaceAndSkip(page, "Studio Tari");

  const memberContext = await browser.newContext();
  const memberPage = await memberContext.newPage();
  const memberEmail = await registerUser(memberPage, {
    name: "Gita Anggota",
    prefix: "pm-member",
  });
  await seedMemberWithProjects({
    ownerEmail,
    memberEmail,
    projectNames: ["Website Toko", "Aplikasi Kasir"],
    memberViewAll: false,
  });

  // Belum ditambahkan ke project mana pun.
  await memberPage.goto("/projects");
  await expect(
    memberPage.getByText("Minta Owner atau Admin menambahkanmu ke project."),
  ).toBeVisible(AFTER_SAVE);
  await memberPage.goto("/projects/project-e2e-1");
  await expect(
    memberPage.getByRole("heading", { name: "Website Toko" }),
  ).toHaveCount(0);

  // Owner menambahkan Gita ke "Website Toko".
  await page.goto("/projects/project-e2e-1");
  await page.getByRole("tab", { name: /^Anggota/ }).click();
  await page
    .getByLabel("Tambah anggota")
    .selectOption({ label: `Gita Anggota (${memberEmail})` });
  await page.getByRole("button", { name: "Tambahkan" }).click();
  await expect(
    page.getByText("Gita Anggota ditambahkan ke project."),
  ).toBeVisible(AFTER_SAVE);
  await expect(
    page
      .getByRole("list", { name: "Anggota project" })
      .getByText("Gita Anggota"),
  ).toBeVisible(AFTER_SAVE);

  // Gita sekarang hanya melihat project itu.
  await memberPage.goto("/projects");
  const table = memberPage.getByRole("table", { name: "Daftar project" });
  await expect(table.getByRole("link", { name: "Website Toko" })).toBeVisible(
    AFTER_SAVE,
  );
  await expect(table.getByText("Aplikasi Kasir")).toHaveCount(0);
  await table.getByRole("link", { name: "Website Toko" }).click();
  await expect(
    memberPage.getByRole("heading", { name: "Website Toko" }),
  ).toBeVisible(AFTER_SAVE);
  // Tanpa akses kelola project: tidak ada tombol ubah.
  await expect(memberPage.getByRole("button", { name: "Ubah" })).toHaveCount(0);

  // Owner mengeluarkan Gita; aksesnya langsung hilang.
  await page.getByRole("button", { name: "Keluarkan Gita Anggota" }).click();
  await expect(
    page.getByText("Gita Anggota dikeluarkan dari project."),
  ).toBeVisible(AFTER_SAVE);
  await memberPage.reload();
  await expect(
    memberPage.getByRole("heading", { name: "Website Toko" }),
  ).toHaveCount(0, AFTER_SAVE);

  await page.getByRole("tab", { name: "Riwayat" }).click();
  const history = page.getByRole("tabpanel", { name: "Riwayat" });
  await expect(
    history.getByText(
      'Tari Owner menambahkan Gita Anggota ke project "Website Toko"',
    ),
  ).toBeVisible(AFTER_SAVE);

  await memberContext.close();
});
