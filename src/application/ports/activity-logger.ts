import type { ActivityActor, ActivityEntry } from "@/domain/entities/activity";

/**
 * Menulis satu baris log aktivitas. Wajib dipanggil di dalam `TransactionRunner.run` yang
 * sama dengan perubahan datanya, sehingga perubahan dan log tersimpan atau batal bersama.
 * Implementasi membuat `summary` dan membuang field sensitif lewat `createActivityLog`.
 */
export interface ActivityLogger {
  log(actor: ActivityActor, entry: ActivityEntry): Promise<void>;
}
