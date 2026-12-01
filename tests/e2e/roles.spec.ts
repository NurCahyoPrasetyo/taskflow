import { expect, test } from "@playwright/test";
import { seedMemberWithProjects } from "./db";
import { AFTER_SAVE, createWorkspaceAndSkip, registerUser } from "./helpers";

// Butuh database dev (DATABASE_URL di .env.local). Anggota dan anggota project diisi langsung
// ke database agar test fokus ke role; alur undangan diuji di members.spec.ts dan UI anggota
// project di projects.spec.ts. Semua data dihapus di global-teardown.ts.

test("matikan Lihat semua project untuk Member: Member hanya melihat project tempat ia ditugaskan", async ({
  page,
  browser,
}) => {
  const ownerEmail = await registerUser(page, {
    name: "Hana Owner",
    prefix: "role-owner",
  });
  await createWorkspaceAndSkip(page, "Studio Hana");

  const memberContext = await browser.newContext();
  const memberPage = await memberContext.newPage();
  const memberEmail = await registerUser(memberPage, {
    name: "Gita Member",
    prefix: "role-member",
  });
  await seedMemberWithProjects({
    ownerEmail,
    memberEmail,
    projectNames: ["Website Toko", "Aplikasi Kasir"],
    assignedProject: "Website Toko",
  });

  const projectList = memberPage.getByRole("table", { name: "Daftar project" });

  // Bawaan: Member melihat semua project.
  await memberPage.goto("/projects");
  await expect(projectList.getByText("Website Toko")).toBeVisible();
  await expect(projectList.getByText("Aplikasi Kasir")).toBeVisible();

  // Member tidak bisa mengubah role.
  await memberPage.goto("/settings/roles");
  await expect(
    memberPage.getByRole("checkbox", {
      name: "Lihat semua project untuk Member",
    }),
  ).toBeDisabled();
  await expect(
    memberPage.getByRole("button", { name: "Simpan perubahan" }),
  ).toHaveCount(0);

  // Owner mematikan "Lihat semua project" untuk Member.
  await page.goto("/settings");
  await page.getByRole("link", { name: "Atur role" }).click();
  await expect(page).toHaveURL(/\/settings\/roles$/);
  await expect(
    page.getByRole("checkbox", {
      name: "Lihat semua project untuk Owner",
    }),
  ).toBeDisabled();
  const viewAll = page.getByRole("checkbox", {
    name: "Lihat semua project untuk Member",
  });
  await expect(viewAll).toBeChecked();
  await viewAll.click();
  await expect(viewAll).not.toBeChecked();
  await page.getByRole("button", { name: "Simpan perubahan" }).click();
  await expect(page.getByRole("status")).toHaveText(
    "Akses role disimpan.",
    AFTER_SAVE,
  );

  await page.reload();
  await expect(
    page.getByRole("checkbox", { name: "Lihat semua project untuk Member" }),
  ).not.toBeChecked();

  // Member sekarang hanya melihat project tempat ia ditambahkan.
  await memberPage.goto("/projects");
  await expect(
    memberPage.getByText(
      "Kamu melihat project tempat kamu ditambahkan sebagai anggota.",
    ),
  ).toBeVisible();
  await expect(projectList.getByText("Website Toko")).toBeVisible();
  await expect(projectList.getByText("Aplikasi Kasir")).toHaveCount(0);

  // Owner tetap melihat semua, dan perubahan role tercatat di Aktivitas.
  await page.goto("/projects");
  await expect(
    page
      .getByRole("table", { name: "Daftar project" })
      .getByText("Aplikasi Kasir"),
  ).toBeVisible();
  await page.goto("/activity");
  await expect(
    page.getByText('Hana Owner mengubah akses role "Member"'),
  ).toBeVisible();

  await memberContext.close();
});

test("buat, ganti nama, dan hapus role custom", async ({ page }) => {
  await registerUser(page, { name: "Indra Admin", prefix: "role-custom" });
  await createWorkspaceAndSkip(page, "Studio Indra");
  await page.goto("/settings/roles");

  await page.getByLabel("Nama role baru").fill("member");
  await page.getByRole("button", { name: "Tambah role" }).click();
  await expect(
    page.getByText("Nama role sudah dipakai. Pilih nama lain."),
  ).toBeVisible(AFTER_SAVE);

  await page.getByLabel("Nama role baru").fill("Freelancer");
  await page.getByRole("button", { name: "Tambah role" }).click();
  await expect(
    page.getByText('Role "Freelancer" ditambahkan. Centang aksesnya di tabel.'),
  ).toBeVisible(AFTER_SAVE);
  await expect(page.getByLabel("Nama role baru")).toHaveValue("");

  // Role baru mulai tanpa akses; centang satu lalu simpan.
  const createTask = page.getByRole("checkbox", {
    name: "Buat tugas untuk Freelancer",
  });
  await expect(createTask).not.toBeChecked();
  await createTask.click();
  await page.getByRole("button", { name: "Simpan perubahan" }).click();
  await expect(page.getByText("Akses role disimpan.")).toBeVisible(AFTER_SAVE);

  const customRoles = page.getByRole("region", { name: "Role buatan sendiri" });
  await customRoles
    .getByLabel("Nama role", { exact: true })
    .fill("Pekerja Lepas");
  await customRoles.getByRole("button", { name: "Simpan nama" }).click();
  await expect(customRoles.getByText("Nama role disimpan.")).toBeVisible(
    AFTER_SAVE,
  );
  await expect(
    page.getByRole("checkbox", { name: "Buat tugas untuk Pekerja Lepas" }),
  ).toBeChecked();

  await customRoles.getByRole("button", { name: "Hapus" }).click();
  await page.getByRole("button", { name: "Hapus role" }).click();
  // Selama dialog terbuka isi halaman tersembunyi dari pembaca layar, jadi tunggu tanda
  // bahwa daftar role custom sudah kosong.
  await expect(customRoles.getByText(/^Belum ada\./)).toBeVisible(AFTER_SAVE);
  await expect(
    page.getByRole("checkbox", { name: "Buat tugas untuk Pekerja Lepas" }),
  ).toHaveCount(0);

  await page.goto("/activity");
  for (const text of [
    'Indra Admin membuat role "Freelancer"',
    'Indra Admin mengubah akses role "Freelancer"',
    'Indra Admin mengubah nama role dari "Freelancer" menjadi "Pekerja Lepas"',
    'Indra Admin menghapus role "Pekerja Lepas"',
  ]) {
    await expect(page.getByText(text)).toBeVisible();
  }
});
