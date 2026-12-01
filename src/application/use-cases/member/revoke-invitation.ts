import { diffChanges } from "@/domain/entities/activity";
import { NotFoundError } from "@/domain/errors/domain-error";
import type { InvitationRepository } from "@/domain/repositories/invitation-repository";
import type { RequestContext } from "../../context/request-context";
import {
  revokeInvitationSchema,
  type RevokeInvitationInput,
} from "../../dto/member";
import type { ActivityLogger } from "../../ports/activity-logger";
import type { TransactionRunner } from "../../ports/transaction-runner";

/** Batalkan undangan tertunda; link-nya langsung tidak bisa dipakai. */
export class RevokeInvitation {
  constructor(
    private readonly invitations: InvitationRepository,
    private readonly activity: ActivityLogger,
    private readonly tx: TransactionRunner,
  ) {}

  async execute(
    ctx: RequestContext,
    input: RevokeInvitationInput,
  ): Promise<void> {
    const { invitationId } = revokeInvitationSchema.parse(input);
    ctx.require("member.manage");
    const { workspaceId } = ctx;

    await this.tx.run(async () => {
      const invitation = await this.invitations.findById(
        workspaceId,
        invitationId,
      );
      // Undangan yang sudah diterima/dibatalkan tidak lagi tampil di daftar tertunda.
      const closed =
        invitation &&
        (await this.invitations.closePending(
          workspaceId,
          invitation.id,
          "revoked",
        ));
      if (!closed) throw new NotFoundError("invitation", invitationId);

      await this.activity.log(ctx, {
        entityType: "invitation",
        entityId: invitation.id,
        action: "revoked",
        entityLabel: invitation.email,
        changes: diffChanges({ status: "pending" }, { status: "revoked" }),
      });
    });
  }
}
