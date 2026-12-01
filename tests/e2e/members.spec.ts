import { expect, test, type Page } from "@playwright/test";
import { expireInvitation } from "./db";
import { E2E_EMAIL_DOMAIN } from "./e2e-users";
import {
  AFTER_SAVE,
  createWorkspaceAndSkip,
  E2E_PASSWORD,
  registerUser,
} from "./helpers";

// Butuh database dev (DATABASE_URL di .env.local). User dan workspace buatan test dihapus di
// global-teardown.ts.

const inviteeEmail = (prefix: string) =>
  `e2e-${prefix}-${Date.now()}-${test.info().workerIndex}@${E2E_EMAIL_DOMAIN}`;

/** Dari Pengaturan → Anggota: undang `email` dengan `role`, kembalikan link-nya. */
async function createInvite(page: Page, email: string, role: string) {
  await page.goto("/settings/members");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Role", { exact: true }).selectOption({ label: role });
  await page.getByRole("button", { name: "Buat link undangan" }).click();
  const link = page.getByLabel("Link undangan");
  await expect(link).toHaveValue(/\/invite\/[A-Za-z0-9_-]{43}$/, AFTER_SAVE);
  return link.inputValue();
}

test("undang → buka link di sesi lain → bergabung dengan role yang benar; ubah role dan nonaktifkan", async ({
  page,
  browser,
}) => {
  // Dua akun, gabung, ubah role, dan nonaktifkan: lebih lama dari batas bawaan 30 detik.
  test.slow();
  await registerUser(page, { name: "Sari Owner", prefix: "invite-owner" });
  await createWorkspaceAndSkip(page, "Studio Sari");
  await page.goto("/settings");
  await page.getByRole("link", { name: "Atur anggota" }).click();
  await expect(page).toHaveURL(/\/settings\/members$/);

  const email = inviteeEmail("invitee");
  const inviteUrl = await createInvite(page, email, "Admin");
  await expect(
    page
      .getByRole("region", { name: "Undangan yang belum diterima" })
      .getByText(email),
  ).toBeVisible();

  // Sesi lain (belum punya akun): buka link → daftar → kembali ke undangan → gabung.
  const guestContext = await browser.newContext();
  const guest = await guestContext.newPage();
  await guest.goto(inviteUrl);
  await expect(
    guest.getByRole("heading", { name: "Gabung ke Studio Sari" }),
  ).toBeVisible();
  await expect(guest.getByText(/Sari Owner mengundang/)).toContainText(
    "sebagai Admin",
  );
  await guest.getByRole("link", { name: "Daftar akun baru" }).click();
  await expect(guest).toHaveURL(/\/register\?next=/);
  await guest.getByLabel("Nama", { exact: true }).fill("Budi Tamu");
  await guest.getByLabel("Email").fill(email);
  await guest.getByLabel("Kata sandi").fill(E2E_PASSWORD);
  await guest.getByRole("button", { name: "Daftar" }).click();
  await expect(guest).toHaveURL(new URL(inviteUrl).pathname, AFTER_SAVE);
  await guest.getByRole("button", { name: "Gabung ke Studio Sari" }).click();
  await expect(guest).toHaveURL(/\/today$/, AFTER_SAVE);

  // Role Admin: boleh mengundang.
  await guest.goto("/settings/members");
  await expect(
    guest.getByRole("heading", { name: "Undang anggota" }),
  ).toBeVisible();

  // Link yang sama tidak bisa dipakai lagi.
  await guest.goto(inviteUrl);
  await expect(guest.getByText("Undangan ini sudah dipakai.")).toBeVisible();

  // Owner melihat Budi sebagai Admin, lalu menurunkannya ke Member.
  await page.reload();
  const budiRow = page.getByRole("listitem").filter({ hasText: email });
  await expect(budiRow).toContainText("Admin");
  await budiRow.getByLabel("Role Budi Tamu").selectOption({ label: "Member" });
  await budiRow.getByRole("button", { name: "Simpan role" }).click();
  await expect(budiRow.getByRole("status")).toHaveText(
    "Role disimpan.",
    AFTER_SAVE,
  );

  // Member tidak bisa lagi mengundang.
  await guest.goto("/settings/members");
  await expect(
    guest.getByRole("heading", { name: "Anggota (2 aktif)" }),
  ).toBeVisible();
  await expect(
    guest.getByRole("heading", { name: "Undang anggota" }),
  ).toHaveCount(0);

  // Owner satu-satunya tidak bisa menonaktifkan dirinya.
  const ownerRow = page.getByRole("listitem").filter({ hasText: "(kamu)" });
  await expect(
    ownerRow.getByRole("button", { name: "Nonaktifkan Sari Owner" }),
  ).toBeDisabled();
  await expect(ownerRow).toContainText("Workspace butuh minimal satu Owner");

  await budiRow.getByRole("button", { name: "Nonaktifkan Budi Tamu" }).click();
  await expect(budiRow.getByRole("status")).toHaveText(
    "Anggota dinonaktifkan.",
    AFTER_SAVE,
  );
  await expect(budiRow).toContainText("Nonaktif");

  // Anggota nonaktif tidak bisa membuka workspace lagi.
  await guest.goto("/today");
  await expect(guest).toHaveURL(/\/onboarding$/, AFTER_SAVE);

  await page.goto("/activity");
  for (const text of [
    `Sari Owner mengundang "${email}" sebagai Admin`,
    "Budi Tamu bergabung ke workspace sebagai Admin",
    'Sari Owner mengubah role "Budi Tamu" dari Admin menjadi Member',
    'Sari Owner menonaktifkan anggota "Budi Tamu"',
  ]) {
    await expect(page.getByText(text)).toBeVisible();
  }

  await guestContext.close();
});

test("link kedaluwarsa dan link yang dibatalkan ditolak", async ({
  page,
  browser,
}) => {
  test.slow();
  await registerUser(page, { name: "Tono Owner", prefix: "invite-expired" });
  await createWorkspaceAndSkip(page, "Studio Tono");

  const email = inviteeEmail("expired");
  const expiredUrl = await createInvite(page, email, "Member");
  await expireInvitation(email);

  const guestContext = await browser.newContext();
  const guest = await guestContext.newPage();
  await guest.goto(expiredUrl);
  await expect(
    guest.getByRole("heading", { name: "Undangan tidak bisa dipakai" }),
  ).toBeVisible();
  await expect(guest.getByText(/sudah kedaluwarsa/)).toBeVisible();

  // Undang ulang menghasilkan link baru; lalu dibatalkan.
  await page.reload();
  const pending = page.getByRole("region", {
    name: "Undangan yang belum diterima",
  });
  await expect(pending.getByText("Kedaluwarsa", { exact: true })).toBeVisible();
  const freshUrl = await createInvite(page, email, "Member");
  expect(freshUrl).not.toBe(expiredUrl);
  await expect(pending.getByText("Kedaluwarsa", { exact: true })).toHaveCount(
    0,
  );
  await pending
    .getByRole("button", { name: `Batalkan undangan ${email}` })
    .click();
  await expect(pending.getByText(/^Tidak ada\./)).toBeVisible(AFTER_SAVE);

  await guest.goto(freshUrl);
  await expect(guest.getByText(/sudah dibatalkan/)).toBeVisible();

  await guest.goto("/invite/link-ngawur-yang-tidak-ada");
  await expect(
    guest.getByRole("heading", { name: "Link undangan tidak dikenal" }),
  ).toBeVisible();

  await page.goto("/activity");
  await expect(
    page.getByText(`Tono Owner membatalkan undangan "${email}"`).first(),
  ).toBeVisible();

  await guestContext.close();
});
