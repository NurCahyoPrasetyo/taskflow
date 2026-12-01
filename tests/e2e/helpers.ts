import { expect, test, type Page } from "@playwright/test";
import { E2E_EMAIL_DOMAIN } from "./e2e-users";

export const E2E_PASSWORD = "rahasia-e2e-123";

/**
 * Batas tunggu setelah server action (simpan, masuk): beberapa query berurutan ke database
 * dev yang remote dan hash kata sandi bisa lebih dari 5 detik saat test berjalan paralel.
 */
export const AFTER_SAVE = { timeout: 15_000 };

/** Daftar akun baru; user baru selalu diarahkan ke langkah pertama onboarding. */
export async function registerUser(
  page: Page,
  { name, prefix }: { name: string; prefix: string },
): Promise<string> {
  const email = `e2e-${prefix}-${Date.now()}-${test.info().workerIndex}@${E2E_EMAIL_DOMAIN}`;
  await page.goto("/register");
  await page.getByLabel("Nama", { exact: true }).fill(name);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Kata sandi").fill(E2E_PASSWORD);
  await page.getByRole("button", { name: "Daftar" }).click();
  await expect(page).toHaveURL(/\/onboarding$/, AFTER_SAVE);
  return email;
}

/** Langkah 1 onboarding diisi, langkah berikutnya dilewati sampai Hari Ini. */
export async function createWorkspaceAndSkip(
  page: Page,
  workspaceName = "Workspace E2E",
) {
  await page.getByLabel("Nama workspace").fill(workspaceName);
  await page.getByRole("button", { name: "Lanjut" }).click();
  await expect(page).toHaveURL(/\/onboarding\/client$/, AFTER_SAVE);
  await page.getByRole("link", { name: "Lewati, atur nanti" }).click();
  await expect(page).toHaveURL(/\/today$/, AFTER_SAVE);
}

/** Akun baru yang sudah punya workspace, berhenti di halaman Hari Ini. */
export async function registerAndOpenApp(
  page: Page,
  user: { name: string; prefix: string },
): Promise<string> {
  const email = await registerUser(page, user);
  await createWorkspaceAndSkip(page);
  return email;
}
