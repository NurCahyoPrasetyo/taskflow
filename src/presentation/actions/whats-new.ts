"use server";

import { refresh } from "next/cache";
import { latestWhatsNewVersion } from "@/content/whats-new";
import { markWhatsNewSeen } from "@/lib/container";
import { getRequestContext } from "@/lib/request-context";

/** Dipanggil saat halaman What's New dibuka; badge di menu hilang setelahnya. */
export async function markWhatsNewSeenAction(): Promise<void> {
  const ctx = await getRequestContext();
  const { changed } = await markWhatsNewSeen().execute(ctx, {
    latestVersion: latestWhatsNewVersion,
  });
  // Layout (app) tidak dirender ulang saat navigasi, jadi sidebar perlu disegarkan.
  if (changed) refresh();
}
