import { sql } from "drizzle-orm";
import type { ActivityLogger } from "@/application/ports/activity-logger";
import {
  createActivityLog,
  type ActivityActor,
  type ActivityEntry,
} from "@/domain/entities/activity";
import type { Database } from "../db/client";
import { executor } from "../db/drizzle-transaction-runner";
import { activityLog } from "../db/schema";

/** Info request yang ikut disimpan di `activity_log.metadata`. */
export type ActivityMetadata = {
  ip?: string;
  userAgent?: string;
};

/** Ambil IP dan user agent dari header request (di Vercel, IP asli di `x-forwarded-for`). */
export function metadataFromHeaders(headers: Headers): ActivityMetadata {
  const ip =
    headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    headers.get("x-real-ip") ||
    undefined;
  const userAgent = headers.get("user-agent") ?? undefined;
  return { ip, userAgent };
}

function compact(metadata: ActivityMetadata): ActivityMetadata | null {
  const entries = Object.entries(metadata).filter(([, value]) => value);
  return entries.length ? Object.fromEntries(entries) : null;
}

/**
 * Menulis log lewat `executor(db)`, jadi ikut transaksi `DrizzleTransactionRunner` yang
 * sedang berjalan: bila mutasinya gagal, log ikut dibatalkan. `created_at` diisi
 * `clock_timestamp()` (waktu insert), bukan bawaan `now()` yang sama untuk satu transaksi,
 * agar beberapa log dalam satu transaksi tetap berurutan (dipakai Urungkan pindah status).
 */
export class DrizzleActivityLogger implements ActivityLogger {
  constructor(
    private readonly db: Database,
    private readonly metadata: () => Promise<ActivityMetadata> = async () => ({}),
  ) {}

  async log(actor: ActivityActor, entry: ActivityEntry): Promise<void> {
    await executor(this.db)
      .insert(activityLog)
      .values({
        ...createActivityLog(actor, entry),
        metadata: compact(await this.metadata()),
        createdAt: sql`clock_timestamp()`,
      });
  }
}
