// @vitest-environment node
import { eq } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";
import { AuthenticationError } from "@/domain/errors/domain-error";
import { createAuth } from "@/infrastructure/auth/better-auth";
import { BetterAuthService } from "@/infrastructure/auth/better-auth-service";
import { createDatabase } from "@/infrastructure/db/client";
import * as schema from "@/infrastructure/db/schema";

// Butuh database dev yang sudah dimigrasi. Better Auth menulis dengan koneksinya sendiri
// (tidak bisa dibungkus transaksi test), jadi user test dihapus lagi di afterAll;
// session, account, dan user_preference ikut terhapus lewat cascade.
const url = process.env.DATABASE_URL ?? "";
const ready = Boolean(url && process.env.BETTER_AUTH_SECRET);

describe.skipIf(!ready)("autentikasi (integrasi)", () => {
  const database = createDatabase(url || "postgres://skipped");
  const { db } = database;
  const email = `it-${crypto.randomUUID()}@integration.taskflow.test`;

  afterAll(async () => {
    await db.delete(schema.user).where(eq(schema.user.email, email));
    await database.close();
  });

  it("daftar membuat user, akun kata sandi, dan preferensi bawaan", async () => {
    const auth = new BetterAuthService(createAuth(db), new Headers());

    await auth.signUp({ name: "Tes Integrasi", email, password: "rahasia123" });

    const [created] = await db
      .select()
      .from(schema.user)
      .where(eq(schema.user.email, email));
    expect(created).toMatchObject({ name: "Tes Integrasi" });

    const [account] = await db
      .select()
      .from(schema.account)
      .where(eq(schema.account.userId, created!.id));
    expect(account?.providerId).toBe("credential");
    expect(account?.password).not.toBe("rahasia123");

    const [preference] = await db
      .select()
      .from(schema.userPreference)
      .where(eq(schema.userPreference.userId, created!.id));
    expect(preference).toMatchObject({
      theme: "system",
      lastSeenVersion: null,
    });
  });

  it("kata sandi salah ditolak sebagai invalid_credentials", async () => {
    const auth = new BetterAuthService(createAuth(db), new Headers());

    const failure = await auth
      .signIn({ email, password: "salah-sekali" })
      .catch((error: unknown) => error);

    expect(failure).toBeInstanceOf(AuthenticationError);
    expect((failure as AuthenticationError).reason).toBe("invalid_credentials");
  });
});
