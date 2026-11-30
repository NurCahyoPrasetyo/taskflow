import type { UserPreferenceRepository } from "@/domain/repositories/user-preference-repository";
import { hasUnseenVersion } from "@/domain/value-objects/app-version";
import type { RequestContext } from "../../context/request-context";
import {
  whatsNewVersionSchema,
  type WhatsNewVersionInput,
} from "../../dto/whats-new";
import type { TransactionRunner } from "../../ports/transaction-runner";

/**
 * Menandai What's New sudah dibaca sampai `latestVersion`. Hanya mengubah penanda baca
 * milik user sendiri, jadi tanpa permission dan tanpa log aktivitas
 * (pengecualian di architecture.md#log-aktivitas). Tidak pernah menurunkan versi.
 */
export class MarkWhatsNewSeen {
  constructor(
    private readonly preferences: UserPreferenceRepository,
    private readonly tx: TransactionRunner,
  ) {}

  async execute(
    ctx: RequestContext,
    input: WhatsNewVersionInput,
  ): Promise<{ changed: boolean }> {
    const { latestVersion } = whatsNewVersionSchema.parse(input);

    return this.tx.run(async () => {
      const lastSeen = await this.preferences.findLastSeenVersion(ctx.user.id);
      if (!hasUnseenVersion(latestVersion, lastSeen)) return { changed: false };

      await this.preferences.saveLastSeenVersion(ctx.user.id, latestVersion);
      return { changed: true };
    });
  }
}
