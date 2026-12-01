import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import {
  MAX_PASSWORD_LENGTH,
  MIN_PASSWORD_LENGTH,
} from "@/application/dto/auth";
import { logSessionActivitySafely } from "../activity/session-activity";
import type { Database, DbExecutor } from "../db/client";
import { getDb } from "../db/client";
import { requireEnv } from "../db/env";
import * as schema from "../db/schema";

/** Setiap user baru langsung punya baris preferensi (tema, versi What's New terakhir). */
export async function ensureUserPreference(db: DbExecutor, userId: string) {
  await db
    .insert(schema.userPreference)
    .values({ userId })
    .onConflictDoNothing();
}

export function createAuth(db: Database) {
  return betterAuth({
    secret: requireEnv("BETTER_AUTH_SECRET"),
    baseURL: requireEnv("BETTER_AUTH_URL"),
    database: drizzleAdapter(db, {
      provider: "pg",
      schema: {
        user: schema.user,
        session: schema.session,
        account: schema.account,
        verification: schema.verification,
      },
    }),
    emailAndPassword: {
      enabled: true,
      autoSignIn: true,
      minPasswordLength: MIN_PASSWORD_LENGTH,
      maxPasswordLength: MAX_PASSWORD_LENGTH,
    },
    session: {
      expiresIn: 60 * 60 * 24 * 30, // 30 hari
      updateAge: 60 * 60 * 24, // diperpanjang sekali sehari saat aktif
    },
    databaseHooks: {
      user: {
        create: {
          after: (user) => ensureUserPreference(db, user.id),
        },
      },
      // Masuk/keluar dicatat di log aktivitas (setelah daftar belum ada workspace → dilewati).
      session: {
        create: {
          after: (session) =>
            logSessionActivitySafely(db, session, "logged_in"),
        },
        delete: {
          after: (session) =>
            logSessionActivitySafely(db, session, "logged_out"),
        },
      },
    },
    // nextCookies harus plugin terakhir: menulis cookie sesi saat dipanggil dari server action.
    plugins: [nextCookies()],
  });
}

export type Auth = ReturnType<typeof createAuth>;

// Disimpan per modul (bukan di globalThis) agar perubahan konfigurasi, misal hook, langsung
// berlaku setelah hot reload `next dev`. Koneksi database tetap dipakai bersama lewat getDb().
let auth: Auth | undefined;

/** Instance Better Auth aplikasi, dibuat saat pertama kali dipakai. */
export function getAuth(): Auth {
  auth ??= createAuth(getDb());
  return auth;
}
