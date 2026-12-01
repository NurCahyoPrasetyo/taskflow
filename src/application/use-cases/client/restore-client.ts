import { NotFoundError } from "@/domain/errors/domain-error";
import type { ClientRepository } from "@/domain/repositories/client-repository";
import type { RequestContext } from "../../context/request-context";
import { clientIdSchema, type ClientIdInput } from "../../dto/client";
import type { ActivityLogger } from "../../ports/activity-logger";
import type { TransactionRunner } from "../../ports/transaction-runner";

/** Pulihkan client yang dihapus (tombol Urungkan). Kodenya tetap miliknya selama dihapus. */
export class RestoreClient {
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
      const client = await this.clients.findDeletedById(workspaceId, clientId);
      if (!client) throw new NotFoundError("client", clientId);

      await this.clients.restore(workspaceId, clientId);
      await this.activity.log(ctx, {
        entityType: "client",
        entityId: clientId,
        action: "restored",
        entityLabel: client.name,
      });
    });
  }
}
