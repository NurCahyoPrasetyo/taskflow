import type { UserPreferenceRepository } from "@/domain/repositories/user-preference-repository";
import { hasUnseenVersion } from "@/domain/value-objects/app-version";
import type { RequestContext } from "../../context/request-context";
import {
  whatsNewVersionSchema,
  type WhatsNewStatus,
  type WhatsNewVersionInput,
} from "../../dto/whats-new";

/** Apakah user perlu melihat badge What's New di menu. */
export class GetWhatsNewStatus {
  constructor(private readonly preferences: UserPreferenceRepository) {}

  async execute(
    ctx: RequestContext,
    input: WhatsNewVersionInput,
  ): Promise<WhatsNewStatus> {
    const { latestVersion } = whatsNewVersionSchema.parse(input);
    const lastSeen = await this.preferences.findLastSeenVersion(ctx.user.id);
    return { hasUnseen: hasUnseenVersion(latestVersion, lastSeen) };
  }
}
