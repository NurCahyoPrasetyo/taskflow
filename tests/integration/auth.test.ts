// @vitest-environment node
import { and, eq, inArray } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";
import { CreateWorkspace } from "@/application/use-cases/workspace/create-workspace";
import { AuthenticationError } from "@/domain/errors/domain-error";
import { DrizzleActivityLogger } from "@/infrastructure/activity/drizzle-activity-logger";
import { createAuth } from "@/infrastructure/auth/better-auth";
import { BetterAuthService } from "@/infrastructure/auth/better-auth-service";
import { createDatabase } from "@/infrastructure/db/client";
import { DrizzleTransactionRunner } from "@/infrastructure/db/drizzle-transaction-runner";
import * as schema from "@/infrastructure/db/schema";
import { DrizzleMemberRepository } from "@/infrastructure/repositories/drizzle-member-repository";
import { DrizzleRoleRepository } from "@/infrastructure/repositories/drizzle-role-repository";
import { DrizzleUserPreferenceRepository } from "@/infrastructure/repositories/drizzle-user-preference-repository";
import { DrizzleWorkspaceRepository } from "@/infrastructure/repositories/drizzle-workspace-repository";

// Butuh database dev yang sudah dimigrasi. Better Auth menulis dengan koneksinya sendiri
// (tidak bisa dibungkus transaksi test), jadi user test dihapus lagi di afterAll;
// session, account, dan user_preference ikut terhapus lewat cascade. Workspace miliknya
// (beserta log aktivitas) dihapus lebih dulu karena owner_id menahan penghapusan user.
const url = process.env.DATABASE_URL ?? "";
const ready = Boolean(url && process.env.BETTER_AUTH_SECRET);

describe.skipIf(!ready)("autentikasi (integrasi)", () => {
  const database = createDatabase(url || "postgres://skipped");
  const { db } = database;
  const email = `it-${crypto.randomUUID()}@integration.taskflow.test`;

  afterAll(async () => {
    const users = db
      .select({ id: schema.user.id })
      .from(schema.user)
      .where(eq(schema.user.email, email));
    await db
      .delete(schema.workspace)
      .where(inArray(schema.workspace.ownerId, users));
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

  it("masuk dan keluar tercatat di log aktivitas workspace user", async () => {
    const auth = createAuth(db);
    const [created] = await db
      .select({ id: schema.user.id, name: schema.user.name })
      .from(schema.user)
      .where(eq(schema.user.email, email));
    const workspace = await new CreateWorkspace(
      new DrizzleWorkspaceRepository(db),
      new DrizzleRoleRepository(db),
      new DrizzleMemberRepository(db),
      new DrizzleUserPreferenceRepository(db),
      new DrizzleActivityLogger(db),
      new DrizzleTransactionRunner(db),
    ).execute(
      {
        user: { id: created!.id, name: created!.name, email },
        session: { id: "session", expiresAt: new Date() },
      },
      { name: "Studio Auth" },
    );

    const signedIn = await auth.api.signInEmail({
      body: { email, password: "rahasia123" },
      headers: new Headers({ "user-agent": "Vitest" }),
      returnHeaders: true,
    });
    const cookie = signedIn.headers.get("set-cookie")!.split(";")[0]!;
    await auth.api.signOut({ headers: new Headers({ cookie }) });

    const logs = await db
      .select({
        action: schema.activityLog.action,
        summary: schema.activityLog.summary,
        actorId: schema.activityLog.actorId,
      })
      .from(schema.activityLog)
      .where(
        and(
          eq(schema.activityLog.workspaceId, workspace.id),
          eq(schema.activityLog.entityType, "user"),
        ),
      );
    expect(logs).toEqual(
      expect.arrayContaining([
        {
          action: "logged_in",
          summary: "Tes Integrasi masuk",
          actorId: created!.id,
        },
        {
          action: "logged_out",
          summary: "Tes Integrasi keluar",
          actorId: created!.id,
        },
      ]),
    );
  }, 30_000);
});
