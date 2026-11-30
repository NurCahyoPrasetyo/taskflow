import { expect, test, type Page } from "@playwright/test";
import { E2E_EMAIL_DOMAIN } from "./e2e-users";

// Butuh database dev (DATABASE_URL di .env.local). User e2e dihapus di global-teardown.ts.
const password = "rahasia-e2e-123";

async function fillLogin(page: Page, email: string, secret: string) {
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Kata sandi").fill(secret);
  await page.getByRole("button", { name: "Masuk" }).click();
}

test("daftar → masuk → keluar", async ({ page }) => {
  const email = `e2e-${Date.now()}-${test.info().workerIndex}@${E2E_EMAIL_DOMAIN}`;

  await page.goto("/register");
  await page.getByLabel("Nama").fill("Budi E2E");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Kata sandi").fill(password);
  await page.getByRole("button", { name: "Daftar" }).click();

  await expect(page).toHaveURL(/\/today$/);
  await expect(
    page.getByText("Halo, Budi E2E.", { exact: false }),
  ).toBeVisible();

  await page.getByRole("button", { name: "Menu akun" }).click();
  await page.getByRole("menuitem", { name: "Keluar" }).click();
  await expect(page).toHaveURL(/\/login$/);

  await page.goto("/today");
  await expect(page).toHaveURL(/\/login\?next=%2Ftoday$/);

  await fillLogin(page, email, "kata-sandi-salah");
  await expect(
    page.getByRole("alert").filter({
      hasText:
        "Email atau kata sandi tidak cocok. Periksa lagi lalu coba masuk kembali.",
    }),
  ).toBeVisible();
  await expect(page.getByLabel("Email")).toHaveValue(email);

  await page.getByLabel("Kata sandi").fill(password);
  await page.getByRole("button", { name: "Masuk" }).click();
  await expect(page).toHaveURL(/\/today$/);
  await expect(
    page.getByText("Halo, Budi E2E.", { exact: false }),
  ).toBeVisible();
});

test("halaman aplikasi tanpa sesi diarahkan ke Masuk", async ({ page }) => {
  await page.goto("/today");

  await expect(page).toHaveURL(/\/login\?next=%2Ftoday$/);
  await expect(page.getByRole("heading", { name: "Masuk" })).toBeVisible();
});

test("cookie sesi palsu tetap diarahkan ke Masuk", async ({
  page,
  context,
}) => {
  await context.addCookies([
    {
      name: "better-auth.session_token",
      value: "palsu.palsu",
      url: test.info().project.use.baseURL!,
    },
  ]);

  await page.goto("/today");

  await expect(page).toHaveURL(/\/login/);
  await expect(page.getByRole("heading", { name: "Masuk" })).toBeVisible();
});

test("form daftar menampilkan pesan yang jelas", async ({ page }) => {
  await page.goto("/register");
  await page.getByLabel("Email").fill("bukan-email");
  await page.getByLabel("Kata sandi").fill("pendek");
  await page.getByRole("button", { name: "Daftar" }).click();

  await expect(page.getByText("Nama wajib diisi.")).toBeVisible();
  await expect(page.getByText(/Format email belum benar/)).toBeVisible();
  await expect(page.getByText("Kata sandi minimal 8 karakter.")).toBeVisible();
});
