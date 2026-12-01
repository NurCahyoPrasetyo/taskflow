import { invitationState } from "@/domain/entities/invitation";
import type { InvitationRepository } from "@/domain/repositories/invitation-repository";
import {
  invitationTokenSchema,
  type InvitationPreviewDto,
  type InvitationTokenInput,
} from "../../dto/member";
import { systemClock, type Clock } from "../../ports/clock";
import type { InvitationTokens } from "../../ports/invitation-tokens";

/**
 * Isi halaman terima undangan. Boleh dibuka tanpa login: memegang link (token rahasia)
 * sudah cukup untuk melihat nama workspace dan role. Null bila link tidak dikenal.
 */
export class GetInvitation {
  constructor(
    private readonly invitations: InvitationRepository,
    private readonly tokens: InvitationTokens,
    private readonly clock: Clock = systemClock,
  ) {}

  async execute(
    input: InvitationTokenInput,
  ): Promise<InvitationPreviewDto | null> {
    const parsed = invitationTokenSchema.safeParse(input);
    if (!parsed.success) return null;

    const invitation = await this.invitations.findByTokenHash(
      this.tokens.hash(parsed.data.token),
    );
    if (!invitation) return null;
    return {
      workspaceName: invitation.workspaceName,
      roleName: invitation.roleName,
      email: invitation.email,
      inviterName: invitation.inviterName,
      state: invitationState(invitation, this.clock.now()),
      expiresAt: invitation.expiresAt,
    };
  }
}
