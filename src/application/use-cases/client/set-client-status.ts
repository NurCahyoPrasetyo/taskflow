import { NotFoundError } from "@/domain/errors/domain-error";
import type { ClientRepository } from "@/domain/repositories/client-repository";
import type { RequestContext } from "../../context/request-context";
import {
  setClientStatusSchema,
  type SetClientStatusInput,
} from "../../dto/client";
import type { ActivityLogger } from "../../ports/activity-logger";
import type { TransactionRunner } from "../../ports/transaction-runner";

/**
 * Nonaktifkan client yang sudah tidak bekerja sama, atau aktifkan lagi. Data dan project-nya
 * tetap ada; client nonaktif bisa disaring di tabel Client.
 */
export class SetClientStatus {
  constructor(
    private readonly clients: ClientRepository,
    private readonly activity: ActivityLogger,
    private readonly tx: TransactionRunner,
  ) {}

  async execute(
    ctx: RequestContext,
    input: SetClientStatusInput,
  ): Promise<{ changed: boolean }> {
    const { clientId, isActive } = setClientStatusSchema.parse(input);
    ctx.require("client.manage");
    const { workspaceId } = ctx;

    return this.tx.run(async () => {
      const client = await this.clients.findById(workspaceId, clientId);
      if (!client) throw new NotFoundError("client", clientId);
      if (client.isActive === isActive) return { changed: false };

      await this.clients.update(workspaceId, clientId, { isActive });
      await this.activity.log(ctx, {
        entityType: "client",
        entityId: clientId,
        action: isActive ? "activated" : "deactivated",
        entityLabel: client.name,
        changes: { isActive: { before: client.isActive, after: isActive } },
      });
      return { changed: true };
    });
  }
}
