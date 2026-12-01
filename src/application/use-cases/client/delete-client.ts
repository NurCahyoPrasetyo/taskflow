import { assertClientDeletable } from "@/domain/entities/client";
import { NotFoundError } from "@/domain/errors/domain-error";
import type { ClientRepository } from "@/domain/repositories/client-repository";
import type { RequestContext } from "../../context/request-context";
import { clientIdSchema, type ClientIdInput } from "../../dto/client";
import type { ActivityLogger } from "../../ports/activity-logger";
import type { TransactionRunner } from "../../ports/transaction-runner";

/**
 * Hapus client (soft delete, bisa dipulihkan lewat `RestoreClient`). Client yang masih punya
 * project aktif ditolak `ClientInUseError`; project arsip tetap menunjuk ke client ini.
 */
export class DeleteClient {
  constructor(
    private readonly clients: ClientRepository,
    private readonly activity: ActivityLogger,
    private readonly tx: TransactionRunner,
  ) {}

  async execute(ctx: RequestContext, input: ClientIdInput): Promise<void> {
    const { clientId } = clientIdSchema.parse(input);
    ctx.require("client.manage");
    const { workspaceId } = ctx;

    await this.tx.run(async () => {
      const client = await this.clients.findById(workspaceId, clientId);
      if (!client) throw new NotFoundError("client", clientId);
      assertClientDeletable(
        await this.clients.countActiveProjects(workspaceId, clientId),
      );

      await this.clients.softDelete(workspaceId, clientId);
      await this.activity.log(ctx, {
        entityType: "client",
        entityId: clientId,
        action: "deleted",
        entityLabel: client.name,
      });
    });
  }
}
